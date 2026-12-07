import express, { type Request, Response, NextFunction } from "express";
import { registerRoutes } from "./routes";
import { setupVite, serveStatic, log } from "./vite";
import { seedDatabase } from "./init-data";
import runMigration from "./db-migration";

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// Log API requests without their response bodies, which can contain personal
// details (emails on login) and login tokens. Error responses add their
// message, which never contains personal data.
app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;
  let errorMessage: string | undefined;

  const originalResJson = res.json;
  res.json = function (bodyJson, ...args) {
    if (res.statusCode >= 400 && typeof bodyJson?.message === "string") {
      errorMessage = bodyJson.message;
    }
    return originalResJson.apply(res, [bodyJson, ...args]);
  };

  res.on("finish", () => {
    if (path.startsWith("/api")) {
      const duration = Date.now() - start;
      let logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
      if (errorMessage) logLine += ` :: ${errorMessage}`;
      log(logLine);
    }
  });

  next();
});

(async () => {
  try {
    // Run database migration first
    await runMigration();
    
    // Then seed the database with initial data
    await seedDatabase();
    
    const server = await registerRoutes(app);

    app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
      const status = err.status || err.statusCode || 500;
      const message = err.message || "Internal Server Error";

      res.status(status).json({ message });
      throw err;
    });

    // importantly only setup vite in development and after
    // setting up all the other routes so the catch-all route
    // doesn't interfere with the other routes
    if (app.get("env") === "development") {
      await setupVite(app, server);
    } else {
      serveStatic(app);
    }

    // ALWAYS serve the app on port 5000
    // this serves both the API and the client.
    // It is the only port that is not firewalled.
    const port = 5000;
    server.listen({
      port,
      host: "0.0.0.0",
      reusePort: true,
    }, () => {
      log(`serving on port ${port}`);
    });
  } catch (error) {
    console.error("Server startup error:", error);
  }
})();
