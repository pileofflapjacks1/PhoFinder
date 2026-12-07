import { pool } from "./db";
import { DEFAULT_RESTAURANT_IMAGE } from "@shared/schema";

async function runMigration() {
  try {
    console.log("Starting database migration...");
    
    // Start a transaction
    await pool.query('BEGIN');
    
    // Check if email column exists in users table
    const checkEmailColumn = await pool.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'users' AND column_name = 'email'
    `);
    
    // Add email column if it doesn't exist
    if (checkEmailColumn.rows.length === 0) {
      console.log("Adding email column to users table...");
      await pool.query(`
        ALTER TABLE users 
        ADD COLUMN email TEXT UNIQUE, 
        ADD COLUMN name TEXT,
        ADD COLUMN created_at TIMESTAMP DEFAULT NOW()
      `);
      
      // Set default values for existing rows
      await pool.query(`
        UPDATE users 
        SET email = CONCAT(username, '@example.com'),
            created_at = NOW()
      `);
      
      // Make email column NOT NULL
      await pool.query(`
        ALTER TABLE users 
        ALTER COLUMN email SET NOT NULL
      `);
    } else {
      console.log("Email column already exists, skipping migration.");
    }
    
    // The old admin form defaulted restaurant images to via.placeholder.com,
    // which has shut down. Point those at the bundled placeholder instead.
    const { rows: [{ exists: hasRestaurants }] } = await pool.query(
      `SELECT to_regclass('public.restaurants') IS NOT NULL AS exists`,
    );
    if (hasRestaurants) {
      await pool.query(
        `UPDATE restaurants SET image_url = $1 WHERE image_url LIKE 'https://via.placeholder.com/%'`,
        [DEFAULT_RESTAURANT_IMAGE],
      );
    }

    // Terms of Use acceptance (see users.termsVersion in shared/schema.ts)
    await pool.query(`
      ALTER TABLE users
        ADD COLUMN IF NOT EXISTS terms_version TEXT,
        ADD COLUMN IF NOT EXISTS terms_accepted_at TIMESTAMP
    `);

    // Login tokens for the iPhone app (see apiTokens in shared/schema.ts)
    await pool.query(`
      CREATE TABLE IF NOT EXISTS api_tokens (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL,
        token_hash TEXT NOT NULL UNIQUE,
        created_at TIMESTAMP NOT NULL DEFAULT NOW()
      )
    `);

    // Reporting and blocking (see reviewReports and userBlocks in shared/schema.ts)
    await pool.query(`
      CREATE TABLE IF NOT EXISTS review_reports (
        id SERIAL PRIMARY KEY,
        review_id INTEGER NOT NULL,
        reporter_id INTEGER NOT NULL,
        reason TEXT NOT NULL,
        details TEXT,
        status TEXT NOT NULL DEFAULT 'open',
        created_at TIMESTAMP NOT NULL DEFAULT NOW(),
        CONSTRAINT review_reports_review_reporter UNIQUE (review_id, reporter_id)
      )
    `);
    await pool.query(`
      CREATE TABLE IF NOT EXISTS user_blocks (
        id SERIAL PRIMARY KEY,
        blocker_id INTEGER NOT NULL,
        blocked_id INTEGER NOT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT NOW(),
        CONSTRAINT user_blocks_blocker_blocked UNIQUE (blocker_id, blocked_id)
      )
    `);

    // Push notifications (see deviceTokens and restaurantFollows in shared/schema.ts)
    await pool.query(`
      CREATE TABLE IF NOT EXISTS device_tokens (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL,
        token TEXT NOT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT NOW(),
        -- Named as Drizzle names it, so db:push sees no difference
        CONSTRAINT device_tokens_token_unique UNIQUE (token)
      )
    `);
    await pool.query(`
      CREATE TABLE IF NOT EXISTS restaurant_follows (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL,
        restaurant_id INTEGER NOT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT NOW(),
        CONSTRAINT restaurant_follows_user_restaurant UNIQUE (user_id, restaurant_id)
      )
    `);

    // Commit the transaction
    await pool.query('COMMIT');
    console.log("Database migration completed successfully.");
    
  } catch (error) {
    // Rollback in case of error
    await pool.query('ROLLBACK');
    console.error("Migration error:", error);
    throw error;
  }
}

export default runMigration;