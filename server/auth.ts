import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import { Express, Request, Response, NextFunction } from "express";
import session from "express-session";
import { scrypt, randomBytes, timingSafeEqual } from "crypto";
import { promisify } from "util";
import { storage } from "./storage";
import { User as SelectUser, TERMS_VERSION } from "@shared/schema";

declare global {
  namespace Express {
    interface User extends SelectUser {}
  }
}

const scryptAsync = promisify(scrypt);

// Hash password using scrypt with salt (more secure than bcrypt)
export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const buf = (await scryptAsync(password, salt, 64)) as Buffer;
  return `${buf.toString("hex")}.${salt}`;
}

// Verify password using timing-safe comparison to prevent timing attacks
export async function comparePasswords(supplied: string, stored: string) {
  const [hashed, salt] = stored.split(".");
  // Anything not in "<hash>.<salt>" form (e.g. a legacy plain-text password)
  // can never match, rather than crashing scrypt.
  if (!hashed || !salt) return false;
  const hashedBuf = Buffer.from(hashed, "hex");
  const suppliedBuf = (await scryptAsync(supplied, salt, 64)) as Buffer;
  if (hashedBuf.length !== suppliedBuf.length) return false;
  return timingSafeEqual(hashedBuf, suppliedBuf);
}

// Origins the iPhone app's web view uses (Capacitor), plus any extra ones from
// CORS_ORIGINS (comma-separated). The browser site is same-origin and needs none.
const allowedOrigins = new Set([
  "capacitor://localhost",
  "http://localhost",
  ...(process.env.CORS_ORIGINS?.split(",").map((o) => o.trim()).filter(Boolean) ?? []),
]);

// The app authenticates with "Authorization: Bearer <token>" instead of
// cookies, so CORS never needs to allow credentials.
function cors(req: Request, res: Response, next: NextFunction) {
  const origin = req.get("Origin");
  if (origin && allowedOrigins.has(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization, X-Auth-Mode");
    res.setHeader("Access-Control-Max-Age", "600");
    if (req.method === "OPTIONS") return res.sendStatus(204);
  }
  next();
}

function bearerToken(req: Request): string | undefined {
  const header = req.get("Authorization");
  return header?.startsWith("Bearer ") ? header.slice(7).trim() || undefined : undefined;
}

// Clients that send "X-Auth-Mode: token" (the iPhone app) get a token back
// from login and registration instead of a session cookie.
function wantsToken(req: Request) {
  return req.get("X-Auth-Mode") === "token";
}

export function setupAuth(app: Express) {
  // Generate a secure session secret or use environment variable
  const sessionSecret = process.env.SESSION_SECRET || randomBytes(32).toString("hex");
  
  const sessionSettings: session.SessionOptions = {
    secret: sessionSecret,
    resave: false,
    saveUninitialized: false,
    store: storage.sessionStore,
    cookie: {
      secure: process.env.NODE_ENV === "production", // Only use secure cookies in production
      httpOnly: true, // Prevent client-side JavaScript from accessing cookies
      maxAge: 24 * 60 * 60 * 1000, // 24 hours
      sameSite: "strict" // Prevent CSRF attacks
    }
  };

  app.set("trust proxy", 1); // For proper HTTPS termination behind proxy
  app.use(session(sessionSettings));
  app.use(passport.initialize());
  app.use(passport.session());
  app.use("/api", cors);

  // Log in requests that carry an app token.
  app.use(async (req, _res, next) => {
    const token = bearerToken(req);
    if (!token || req.user) return next();
    try {
      const user = await storage.getUserByApiToken(token);
      if (user) req.user = user;
      next();
    } catch (error) {
      next(error);
    }
  });

  // Configure Passport local strategy to use email instead of username
  passport.use(
    new LocalStrategy(
      { 
        usernameField: 'email' // Use email field for authentication
      }, 
      async (email, password, done) => {
        try {
          const user = await storage.getUserByEmail(email);
          
          if (!user) {
            return done(null, false, { message: "Invalid email or password" });
          }
          
          const isValidPassword = await comparePasswords(password, user.password);
          if (!isValidPassword) {
            return done(null, false, { message: "Invalid email or password" });
          }
          
          return done(null, user);
        } catch (error) {
          return done(error);
        }
      }
    ),
  );

  // Configure how user object is stored in and retrieved from session
  passport.serializeUser((user, done) => done(null, user.id));
  
  passport.deserializeUser(async (id: number, done) => {
    try {
      const user = await storage.getUser(id);
      done(null, user);
    } catch (error) {
      done(error);
    }
  });

  // Register authentication routes
  
  // Registration endpoint
  app.post("/api/register", async (req, res, next) => {
    try {
      const { username, email, password, acceptTerms } = req.body;
      
      // Validate input
      if (!username || !email || !password) {
        return res.status(400).json({ message: "Username, email, and password are required" });
      }
      if (acceptTerms !== true) {
        return res.status(400).json({ message: "You must agree to the Terms of Use" });
      }
      
      // Check if username or email already exists
      const existingUsername = await storage.getUserByUsername(username);
      if (existingUsername) {
        return res.status(400).json({ message: "Username is already taken" });
      }
      
      const existingEmail = await storage.getUserByEmail(email);
      if (existingEmail) {
        return res.status(400).json({ message: "Email is already registered" });
      }
      
      // Create new user with hashed password
      const hashedPassword = await hashPassword(password);
      const created = await storage.createUser({
        username,
        email,
        password: hashedPassword
      });
      const user = (await storage.updateUser(created.id, {
        termsVersion: TERMS_VERSION,
        termsAcceptedAt: new Date(),
      }))!;
      
      // Sanitize user object before returning
      const { password: _, ...safeUser } = user;

      if (wantsToken(req)) {
        const token = await storage.createApiToken(user.id);
        return res.status(201).json({ ...safeUser, token });
      }

      // Log the user in after registration
      req.login(user, (err) => {
        if (err) return next(err);
        res.status(201).json(safeUser);
      });
    } catch (error) {
      console.error("Registration error:", error);
      res.status(500).json({ message: "Internal server error during registration" });
    }
  });

  // Login endpoint
  app.post("/api/login", (req, res, next) => {
    passport.authenticate("local", (err: Error, user: Express.User, info: any) => {
      if (err) return next(err);
      if (!user) return res.status(401).json({ message: info?.message || "Authentication failed" });

      if (wantsToken(req)) {
        const { password, ...safeUser } = user;
        storage
          .createApiToken(user.id)
          .then((token) => res.status(200).json({ ...safeUser, token }))
          .catch(next);
        return;
      }

      req.login(user, (err) => {
        if (err) return next(err);
        
        // Sanitize user object before returning
        const { password, ...safeUser } = user;
        res.status(200).json(safeUser);
      });
    })(req, res, next);
  });

  // Logout endpoint
  app.post("/api/logout", async (req, res, next) => {
    const token = bearerToken(req);
    if (token) {
      try {
        await storage.deleteApiToken(token);
        return res.status(200).json({ message: "Logged out successfully" });
      } catch (error) {
        return next(error);
      }
    }
    req.logout((err) => {
      if (err) return next(err);
      res.status(200).json({ message: "Logged out successfully" });
    });
  });

  // Current user endpoint
  app.get("/api/user", (req, res) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Not authenticated" });
    }
    
    // Sanitize user object before returning
    const { password, ...safeUser } = req.user;
    res.json(safeUser);
  });

  // Agree to the current Terms of Use (existing users, or after the terms change)
  app.post("/api/user/accept-terms", async (req, res, next) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Not authenticated" });
    }
    try {
      const user = await storage.updateUser(req.user.id, {
        termsVersion: TERMS_VERSION,
        termsAcceptedAt: new Date(),
      });
      const { password, ...safeUser } = user!;
      res.json(safeUser);
    } catch (error) {
      next(error);
    }
  });

  // Delete the current user's account and everything tied to it. Apple
  // requires apps that offer sign-up to offer this too. The password is
  // asked again so a borrowed, logged-in phone can't delete the account.
  app.delete("/api/user", async (req, res, next) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Not authenticated" });
    }

    try {
      const { password } = req.body ?? {};
      if (typeof password !== "string" || !(await comparePasswords(password, req.user.password))) {
        return res.status(403).json({ message: "Incorrect password" });
      }
      if (req.user.isAdmin) {
        return res.status(400).json({ message: "Admin accounts can't be deleted from the app" });
      }

      await storage.deleteUser(req.user.id);

      if (bearerToken(req)) {
        return res.status(200).json({ message: "Account deleted" });
      }
      req.logout((err) => {
        if (err) return next(err);
        req.session.destroy(() => {
          res.clearCookie("connect.sid");
          res.status(200).json({ message: "Account deleted" });
        });
      });
    } catch (error) {
      next(error);
    }
  });
}
