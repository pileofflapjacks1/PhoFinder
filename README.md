# PhoFinder

Find and review pho restaurants. Each review rates the four things that make a
bowl of pho: **broth, meat, noodles and greens**, plus an overall score. The
app comes with seed data for restaurants in the Seattle area.

## Features

- Browse restaurants with ratings for each part of the bowl, and sort or filter
  by rating, criteria or price
- Push notifications in the iPhone app: follow a restaurant to hear about new
  reviews; admins get alerts for new reports (see
  [Push notifications](#push-notifications))
- Apple Maps of restaurants, a "near you" list using your location (native
  location in the iPhone app), and directions in Apple Maps (see
  [Maps](#maps-apple-mapkit))
- Accounts with email and password; logged-in users can write reviews
- Users can delete their account and reviews from the user menu
- Users can report reviews and block other users; admins handle reports from
  the dashboard (see [Moderation](#moderation))
- Terms of Use that people agree to at sign-up and before posting (see
  [Terms of Use](#terms-of-use))
- A Privacy Policy at `/privacy` (see [Privacy Policy](#privacy-policy))
- Admin dashboard for adding, editing and deleting restaurants
- iPhone app built from the same code with Capacitor (see [iPhone app](#iphone-app))

## Tech stack

- **Client:** React, Vite, Tailwind CSS, shadcn/ui, TanStack Query, wouter,
  Apple MapKit JS
- **Server:** Express, Passport (local strategy), sessions stored in Postgres
- **Database:** PostgreSQL (Neon serverless driver) with Drizzle ORM
- **Shared:** `shared/schema.ts` defines the tables, Zod validation and types

## Getting started

You need Node.js 20 and a PostgreSQL database. The server uses the Neon
serverless driver, so a [Neon](https://neon.tech) database (or Replit's
built-in Postgres) works out of the box.

```bash
npm install
```

Set the environment variables below, then create the tables:

```bash
npm run db:push
```

Start the development server:

```bash
npm run dev
```

The app and API are served together on <http://localhost:5000>. On first
start the server seeds the review criteria, restaurants and featured dishes.
To also add a few sample reviews for development, set
`SEED_SAMPLE_REVIEWS=true`; never set it in production.

## Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | Yes | Postgres connection string. |
| `SESSION_SECRET` | Recommended | Signs login sessions. If it is not set, a random one is made at each start, which logs everyone out on every restart. |
| `ADMIN_PASSWORD` | For admin access | Password for the `admin` account. Admin login stays disabled until this is set. |
| `ADMIN_EMAIL` | No | Email of the `admin` account when it is first created. Defaults to `admin@example.com`. |
| `MAPKIT_TEAM_ID` | For maps | Your Apple Developer Team ID. See [Maps](#maps-apple-mapkit). |
| `MAPKIT_KEY_ID` | For maps | Key ID of your MapKit JS key. |
| `MAPKIT_PRIVATE_KEY` | For maps | Contents of the key's `.p8` file. Newlines can be written as `\n`. Without the three MapKit variables, maps show "Map unavailable" and everything else works. |
| `VITE_API_URL` | iPhone build only | Public HTTPS address of your server, set in `.env.ios`. See [iPhone app](#iphone-app). |
| `VITE_CONTACT_EMAIL` | For the App Store | Contact email shown on the Support page, in the footer, and in the Terms of Use and Privacy Policy. Apple requires the Support URL to give a way to contact you. |
| `SEED_SAMPLE_REVIEWS` | No | `true` adds a few sample reviews, written as the admin, for development. Leave it unset in production: without it, sample reviews an older version added are removed at startup. |
| `APNS_KEY_ID` | For notifications | Key ID of your Apple Push Notifications key. See [Push notifications](#push-notifications). |
| `APNS_PRIVATE_KEY` | For notifications | Contents of that key's `.p8` file. Newlines can be written as `\n`. |
| `APNS_BUNDLE_ID` | For notifications | The app's bundle ID (`appId` in `capacitor.config.ts`). |
| `APNS_TEAM_ID` | No | Your Team ID. Defaults to `MAPKIT_TEAM_ID`. |
| `APNS_PRODUCTION` | For release builds | `true` for TestFlight and App Store builds. Leave unset for builds run from Xcode, which use Apple's sandbox. |
| `CORS_ORIGINS` | No | Extra comma-separated origins allowed to call the API. The iPhone app's origin is already allowed. |

On Replit, add these under **Secrets**.

## Admin access

On every start the server makes sure a user named `admin` exists, is marked as
an admin, and has `ADMIN_PASSWORD` as its password. To use the dashboard:

1. Set `ADMIN_PASSWORD` and restart the server.
2. Log in with the admin email (`ADMIN_EMAIL`, or `admin@example.com`) and that
   password.
3. Open **Admin Dashboard** from the user menu, or go to `/admin`.

To change the admin password, change `ADMIN_PASSWORD` and restart.

### Adding restaurants

On the dashboard, click **Add Restaurant**:

- **Location:** fill in the address, then click **Find on map**. It looks up
  the coordinates with Apple Maps and shows a map to check the pin. Without the
  `MAPKIT_*` settings, enter the latitude and longitude by hand (in Apple Maps,
  drop a pin on the restaurant). A restaurant can't be saved without a location.
- **Image URL:** optional, and must start with `https://`. Leave it empty to use
  the default image (`client/public/images/restaurant-placeholder.svg`). Use
  photos you have the right to use.
- **Tags:** up to 5 labels, such as **Top Rated** or **Best Broth**. Pick a
  suggestion or type your own.

The server checks the same rules, so the API can't save a restaurant without
them either.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server with hot reload |
| `npm run build` | Builds the client into `dist/public` and the server into `dist/index.js` |
| `npm start` | Runs the production build |
| `npm run check` | Type-checks the whole project |
| `npm run db:push` | Syncs the database tables with `shared/schema.ts` |
| `npm run ios:build` | Builds the client for the iPhone app and copies it into the Xcode project |
| `npm run ios:open` | Opens the Xcode project |

## Moderation

Apple requires apps with user-posted content to let people report it and block
other users, and to act on reports. PhoFinder does this as follows:

- **Report:** the **⋯** menu on a review has **Report review**. The user picks a
  reason (spam, offensive, not about this restaurant, or something else) and can
  add details. The review is then hidden for them.
- **Block:** the same menu has **Block _username_**. Their reviews are hidden
  for the user who blocked them. **Blocked users** in the account menu lists
  them, with **Unblock**.
- **Act on reports:** **Reported Reviews** at the top of the admin dashboard
  lists reviews with open reports. **Remove review** deletes it; **Keep review**
  dismisses the reports. Apple expects reports to be handled within 24 hours.

Hidden reviews still count toward a restaurant's average ratings.

## Terms of Use

The terms are at `/terms`, linked from the footer, the sign-up form and the
"before you post" step. The text is in `client/src/components/terms-content.tsx`.
It's a starting draft: read it, adjust it to your situation, and consider having
a lawyer review it before you publish the app.

- Signing up requires ticking "I agree to the Terms of Use". The server rejects
  registrations without it.
- The server records which version each user agreed to, and when
  (`users.terms_version` and `users.terms_accepted_at`).
- Posting a review requires agreeing to the current version. Accounts from
  before the terms existed see an **I agree** step before the review form.

**When you change the terms,** update `TERMS_VERSION` in `shared/schema.ts`
to the new effective date. Everyone is then asked to agree again before their
next review.

## Maps (Apple MapKit)

Maps use [MapKit JS](https://developer.apple.com/maps/web/), Apple Maps for web
pages, on both the website and in the iPhone app. Each restaurant page also has
a **Directions** link that opens Apple Maps (the Maps app in the iPhone app).

MapKit needs a key from your Apple Developer account. The server uses it to
sign short-lived map tokens (`GET /api/mapkit-token`), so the key itself never
reaches the browser.

1. In your Apple Developer account, under **Certificates, Identifiers &
   Profiles**, create a **Maps ID**, then create a **key** with **MapKit JS**
   enabled for it. Download the `.p8` file (you can only download it once) and
   note the **Key ID**. Apple's guide is
   [Creating a Maps identifier and a private key](https://developer.apple.com/documentation/mapkitjs/creating-a-maps-identifier-and-a-private-key).
2. Find your **Team ID** under **Membership details**.
3. Set `MAPKIT_TEAM_ID`, `MAPKIT_KEY_ID` and `MAPKIT_PRIVATE_KEY` (the `.p8`
   file's contents) on the server, for example in Replit Secrets, and restart.

MapKit JS has a free daily usage allowance; check Apple's current limits.

**Location:** "Near Me" and **Use My Current Location** ask for permission
when tapped. Restaurant pages only show where you are if you've already allowed
location, so opening a restaurant never triggers the prompt. In the iPhone app,
location uses the native location service (`@capacitor/geolocation`).

## Push notifications

In the iPhone app:

- **Follow** on a restaurant page sends a notification when someone reviews it.
  Reviews by people you've blocked, and your own, don't notify you.
- Admins can **Turn on report alerts** on the admin dashboard, to get a
  notification when a review is reported.
- Tapping a notification opens the restaurant, or the admin dashboard.

The app only asks for notification permission when someone taps **Follow** or
**Turn on report alerts**, and works fully without it. The device is registered
to whoever is logged in and unregistered on logout. The website doesn't show
these buttons, since it can't receive the notifications.

### Setup

1. In your Apple Developer account, under **Keys**, create a key with **Apple
   Push Notifications service (APNs)** enabled, download its `.p8` file, and
   note the **Key ID**. (You can enable MapKit JS on the same key and use it for
   both.)
2. Set `APNS_KEY_ID`, `APNS_PRIVATE_KEY` and `APNS_BUNDLE_ID` on the server.
   `APNS_TEAM_ID` defaults to `MAPKIT_TEAM_ID`. Set `APNS_PRODUCTION=true` once
   you ship TestFlight or App Store builds; Xcode builds use the sandbox. If the
   setting doesn't match the build, Apple rejects device tokens and the server
   logs a `BadDeviceToken` hint.
3. In Xcode, select the **App** target, open **Signing & Capabilities**, click
   **+ Capability** and add **Push Notifications**.
4. In Xcode, open `App/App/AppDelegate.swift` and add these two methods inside
   the `AppDelegate` class:

   ```swift
   func application(_ application: UIApplication, didRegisterForRemoteNotificationsWithDeviceToken deviceToken: Data) {
       NotificationCenter.default.post(name: .capacitorDidRegisterForRemoteNotifications, object: deviceToken)
   }

   func application(_ application: UIApplication, didFailToRegisterForRemoteNotificationsWithError error: Error) {
       NotificationCenter.default.post(name: .capacitorDidFailToRegisterForRemoteNotifications, object: error)
   }
   ```

5. Run `npm run ios:build` and test on a real iPhone; the simulator's support
   for remote notifications is limited.

## Privacy Policy

The policy is at `/privacy`, linked from the footer and the sign-up form. The
text is in `client/src/components/privacy-content.tsx`. It's a starting draft
written to match what the app does today; read it and consider a lawyer review
before you publish.

**Keep it accurate.** If you add analytics, ads, crash reporting, a newsletter,
photo uploads or anything else that collects data, update the policy, its
`PRIVACY_EFFECTIVE_DATE`, and your App Store privacy answers.

What the policy relies on in the code:

- Passwords and app tokens are stored hashed; location is used per request and
  never stored.
- Server logs record only method, path, status and timing (plus the message of
  error responses), never response bodies, so no emails or tokens.
- The only outside services the client contacts are Apple Maps (MapKit) and
  Unsplash images.
- Deleting an account removes the account, reviews, reports, blocks, followed
  restaurants, notification tokens, login tokens and sessions.
- The only data sent to Apple's push service is the device token and the
  notification's title and text.

### App Store privacy answers

App Store Connect asks what data the app collects (**App Privacy**). Based on
the code today, these are the likely answers. Check them against Apple's
current definitions before submitting:

| Data type | Collected? | Purpose | Linked to user | Used for tracking |
| --- | --- | --- | --- | --- |
| Contact Info → Email Address | Yes | App Functionality | Yes | No |
| User Content → Other User Content (reviews, reports) | Yes | App Functionality | Yes | No |
| Identifiers → User ID | Yes | App Functionality | Yes | No |
| Identifiers → Device ID | Check Apple's definition: the app stores a push notification token per device | App Functionality | Yes | No |
| Location → Precise Location | No: used for the request and not stored | | | |
| Location → Coarse Location | Possibly, if the map shows: Apple's MapKit receives the map area and IP address | App Functionality | No | No |
| Everything else (analytics, ads, purchases, contacts, health, browsing) | No | | | |

Use `https://<your-server>/privacy` as the **Privacy Policy URL** in App Store
Connect.

## iPhone app

The iPhone app is the same React client wrapped with
[Capacitor](https://capacitorjs.com). It runs on the phone and talks to your
deployed server, logging in with a token instead of a cookie.

### What you need

- A Mac with Xcode and Node.js 24 or later (the Capacitor command-line tool
  requires it)
- An Apple Developer Program membership
- The server deployed at a public HTTPS address (for example, a Replit
  deployment)

### First-time setup

1. Deploy the server, so the app has something to talk to.
2. Choose your bundle ID, for example `com.yourname.phofinder`, and put it in
   `appId` in `capacitor.config.ts`. It must be unique on the App Store.
3. Create `.env.ios` from the example and set your server's address:

   ```bash
   cp .env.ios.example .env.ios
   ```

4. Install dependencies and generate the Xcode project. This creates the `ios/`
   folder, which you should commit:

   ```bash
   npm install
   ```

   ```bash
   npx cap add ios
   ```

5. Build the app and open it in Xcode:

   ```bash
   npm run ios:build
   ```

   ```bash
   npm run ios:open
   ```

6. In Xcode, open `App/App/Info.plist` and add:
   - **Privacy - Location When In Use Usage Description**
     (`NSLocationWhenInUseUsageDescription`), with text such as
     "PhoFinder uses your location to show pho restaurants near you." The app
     can't ask for location without it. (`npm run ios:build` also installs the
     native location plugin into the Xcode project.)
   - **App Uses Non-Exempt Encryption** (`ITSAppUsesNonExemptEncryption`) set
     to **NO**. The app only uses the HTTPS built into iOS, which is exempt, and
     this saves answering the export compliance question for every build.
7. Under **Signing & Capabilities**, choose your team, then run the app on a
   simulator or your iPhone.

After changing the client code, run `npm run ios:build` again and rebuild in
Xcode.

### How app login works

- The app sends `X-Auth-Mode: token` with login and registration, and the
  server returns a token instead of setting a cookie.
- The app stores the token with Capacitor Preferences and sends it as
  `Authorization: Bearer <token>`. Logging out deletes it on the server.
- The server only stores a hash of each token, in the `api_tokens` table, which
  it creates on startup.
- The website is unchanged and still uses its session cookie.

### Before submitting to the App Store

Apple rejects apps that are "just a website" in a wrapper. PhoFinder now uses
native location, Apple Maps with directions in the Maps app, and push
notifications.

Account deletion, reporting, blocking, Terms of Use and a Privacy Policy, which
Apple also requires, are already in place. In App Store Connect:

- **Privacy Policy URL:** `https://<your-server>/privacy`, plus the
  [privacy answers](#app-store-privacy-answers).
- **Support URL:** `https://<your-server>/support`. Set `VITE_CONTACT_EMAIL`
  first (on the server, and in `.env.ios` for the app build), so the page
  shows how to contact you.
- **Review notes:** a demo account's username and password, since writing
  reviews and following restaurants need an account.

Reviewers outside Seattle will see a map with no restaurants near them, so add
restaurants from the admin dashboard for your launch area, and make sure
`SEED_SAMPLE_REVIEWS` is not set on the production server.

## Project layout

```
client/src/
  pages/        home, restaurant details, add review, login, admin dashboard
  components/   restaurant card, map, filters, layout and UI components
  hooks/        auth and toast hooks
server/
  index.ts      starts the server, runs the migration and seed
  routes.ts     API routes
  auth.ts       login, registration and sessions
  storage.ts    database queries
  init-data.ts  seed data and admin account setup
shared/
  schema.ts     tables, validation and types shared by client and server
```

## API

| Method | Path | Access |
| --- | --- | --- |
| GET | `/api/restaurants` | Public |
| GET | `/api/restaurants/search?q=&lat=&lng=` | Public |
| GET | `/api/restaurants/nearby?lat=&lng=&limit=` | Public |
| GET | `/api/restaurants/:id` | Public |
| GET | `/api/restaurants/:id/reviews` | Public |
| POST | `/api/restaurants/:id/reviews` | Logged in |
| POST/PUT/DELETE | `/api/restaurants`, `/api/restaurants/:id` | Admin |
| GET | `/api/criteria`, `/api/featured-dishes` | Public |
| POST | `/api/register` (needs `acceptTerms: true`), `/api/login`, `/api/logout` | Public |
| POST | `/api/user/accept-terms` | Logged in |
| GET | `/api/user`, `/api/admin/check` | Logged in |
| DELETE | `/api/user` (body: `password`) | Logged in, not admins |
| POST | `/api/reviews/:id/report` (body: `reason`, `details`) | Logged in |
| GET | `/api/user/blocks` | Logged in |
| POST/DELETE | `/api/users/:id/block` | Logged in |
| GET | `/api/admin/reports` | Admin |
| POST | `/api/admin/reviews/:id/dismiss-reports` | Admin |
| DELETE | `/api/admin/reviews/:id` | Admin |
