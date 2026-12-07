# PhoFinder

Find and review pho restaurants. Each review rates the four things that make a
bowl of pho: **broth, meat, noodles and greens**, plus an overall score. The
app comes with seed data for restaurants in the Seattle area.

## Features

- Browse restaurants with ratings for each part of the bowl, and sort or filter
  by rating, criteria or price
- Map of restaurants and a "near you" list, using your browser's location
- Accounts with email and password; logged-in users can write reviews
- Admin dashboard for adding, editing and deleting restaurants

## Tech stack

- **Client:** React, Vite, Tailwind CSS, shadcn/ui, TanStack Query, wouter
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
start the server seeds the review criteria, restaurants, featured dishes and
sample reviews.

## Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | Yes | Postgres connection string. |
| `SESSION_SECRET` | Recommended | Signs login sessions. If it is not set, a random one is made at each start, which logs everyone out on every restart. |
| `ADMIN_PASSWORD` | For admin access | Password for the `admin` account. Admin login stays disabled until this is set. |
| `ADMIN_EMAIL` | No | Email of the `admin` account when it is first created. Defaults to `admin@example.com`. |
| `VITE_GOOGLE_MAPS_API_KEY` | For the map | Google Maps JavaScript API key. Without it the map does not load. |

On Replit, add these under **Secrets**.

## Admin access

On every start the server makes sure a user named `admin` exists, is marked as
an admin, and has `ADMIN_PASSWORD` as its password. To use the dashboard:

1. Set `ADMIN_PASSWORD` and restart the server.
2. Log in with the admin email (`ADMIN_EMAIL`, or `admin@example.com`) and that
   password.
3. Open **Admin Dashboard** from the user menu, or go to `/admin`.

To change the admin password, change `ADMIN_PASSWORD` and restart.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server with hot reload |
| `npm run build` | Builds the client into `dist/public` and the server into `dist/index.js` |
| `npm start` | Runs the production build |
| `npm run check` | Type-checks the whole project |
| `npm run db:push` | Syncs the database tables with `shared/schema.ts` |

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
| POST | `/api/register`, `/api/login`, `/api/logout` | Public |
| GET | `/api/user`, `/api/admin/check` | Logged in |
