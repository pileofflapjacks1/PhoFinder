import { pgTable, text, serial, integer, boolean, doublePrecision, timestamp, unique } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// User table with email field and admin role
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  email: text("email").notNull().unique(),
  password: text("password").notNull(),
  name: text("name"),
  isAdmin: boolean("is_admin").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  // Which version of the Terms of Use the user agreed to, and when
  termsVersion: text("terms_version"),
  termsAcceptedAt: timestamp("terms_accepted_at"),
});

// Change this whenever the Terms of Use change. Users who agreed to an older
// version are asked to agree again before posting a review.
export const TERMS_VERSION = "2026-12-07";

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  email: true,
  password: true,
  name: true,
});

// Login tokens for the iPhone app, which can't rely on session cookies.
// Only a SHA-256 hash of each token is stored.
export const apiTokens = pgTable("api_tokens", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  tokenHash: text("token_hash").notNull().unique(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Restaurant table
export const restaurants = pgTable("restaurants", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  address: text("address").notNull(),
  city: text("city").notNull(),
  state: text("state").notNull(),
  zipCode: text("zip_code").notNull(),
  latitude: doublePrecision("latitude").notNull(),
  longitude: doublePrecision("longitude").notNull(),
  description: text("description").notNull(),
  priceLevel: integer("price_level").notNull(), // 1-3 for $, $$, $$$
  imageUrl: text("image_url").notNull(),
  phoneNumber: text("phone_number"),
  website: text("website"),
  tags: text("tags").array(), // For "Top Rated", "Best Broth", etc.
});

export const insertRestaurantSchema = createInsertSchema(restaurants).omit({
  id: true,
});

// Shown for restaurants without a photo. Bundled with the client (it's in
// client/public), so it also works offline in the iPhone app.
export const DEFAULT_RESTAURANT_IMAGE = "/images/restaurant-placeholder.svg";

// Admin input for creating or editing a restaurant. Stricter than the table:
// trims text, requires a real location (0, 0 is the default the old form
// left in, which put the pin in the ocean), and limits tags.
const restaurantFields = z.object({
  name: z.string().trim().min(1, "Enter the restaurant's name").max(120),
  address: z.string().trim().min(1, "Enter the street address").max(200),
  city: z.string().trim().min(1, "Enter the city").max(100),
  state: z.string().trim().min(1, "Enter the state").max(50),
  zipCode: z.string().trim().min(1, "Enter the zip code").max(20),
  latitude: z.coerce.number().min(-90).max(90),
  longitude: z.coerce.number().min(-180).max(180),
  description: z.string().trim().min(1, "Add a short description").max(1000),
  priceLevel: z.coerce.number().int().min(1).max(3),
  // Empty means "use the default image".
  imageUrl: z
    .string()
    .trim()
    .transform((url) => url || DEFAULT_RESTAURANT_IMAGE)
    .refine((url) => url.startsWith("/") || /^https:\/\//.test(url), "Use an https:// image address"),
  phoneNumber: z.string().trim().max(40).nullable().optional(),
  website: z
    .string()
    .trim()
    .refine((url) => url === "" || /^https?:\/\//.test(url), "Start the website with https://")
    .nullable()
    .optional(),
  tags: z.array(z.string().trim().min(1).max(30)).max(5, "Use at most 5 tags").optional(),
});

const hasLocation = (r: { latitude?: number; longitude?: number }) =>
  !(r.latitude === 0 && r.longitude === 0);
const locationMessage = {
  message: "Set the location: use Find on map, or enter the coordinates",
  path: ["latitude"],
};

export const restaurantInputSchema = restaurantFields.refine(hasLocation, locationMessage);
export const restaurantUpdateSchema = restaurantFields.partial().refine(hasLocation, locationMessage);
export type RestaurantInput = z.infer<typeof restaurantInputSchema>;

// Review criteria
export const reviewCriteria = pgTable("review_criteria", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  description: text("description").notNull(),
});

// Reviews
export const reviews = pgTable("reviews", {
  id: serial("id").primaryKey(),
  restaurantId: integer("restaurant_id").notNull(),
  userId: integer("user_id").notNull(),
  overallRating: doublePrecision("overall_rating").notNull(),
  comment: text("comment"),
  visitDate: timestamp("visit_date").notNull(),
});

export const insertReviewSchema = createInsertSchema(reviews).omit({
  id: true,
});

// Individual ratings for each criteria
export const criteriaRatings = pgTable("criteria_ratings", {
  id: serial("id").primaryKey(),
  reviewId: integer("review_id").notNull(),
  criteriaId: integer("criteria_id").notNull(),
  rating: doublePrecision("rating").notNull(), // 1-5 stars
});

export const insertCriteriaRatingSchema = createInsertSchema(criteriaRatings).omit({
  id: true,
});

// Featured pho dishes
export const featuredDishes = pgTable("featured_dishes", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  imageUrl: text("image_url").notNull(),
  tag: text("tag"), // "Most Popular", "Healthiest", etc.
  rating: doublePrecision("rating").notNull(),
});

export const insertFeaturedDishSchema = createInsertSchema(featuredDishes).omit({
  id: true,
});

// Reports of reviews by users. Each user can report a review once.
export const REPORT_REASONS = ["spam", "offensive", "off_topic", "other"] as const;
export type ReportReason = (typeof REPORT_REASONS)[number];

export const reviewReports = pgTable("review_reports", {
  id: serial("id").primaryKey(),
  reviewId: integer("review_id").notNull(),
  reporterId: integer("reporter_id").notNull(),
  reason: text("reason").notNull(), // one of REPORT_REASONS
  details: text("details"),
  status: text("status").notNull().default("open"), // open, dismissed, removed
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => [unique("review_reports_review_reporter").on(t.reviewId, t.reporterId)]);

// Users a user has blocked. Their reviews are hidden from the blocker.
export const userBlocks = pgTable("user_blocks", {
  id: serial("id").primaryKey(),
  blockerId: integer("blocker_id").notNull(),
  blockedId: integer("blocked_id").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => [unique("user_blocks_blocker_blocked").on(t.blockerId, t.blockedId)]);

// iPhone push notification tokens. A device belongs to the user last logged
// in on it.
export const deviceTokens = pgTable("device_tokens", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  token: text("token").notNull().unique(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Restaurants a user follows, to be notified of new reviews.
export const restaurantFollows = pgTable("restaurant_follows", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  restaurantId: integer("restaurant_id").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => [unique("restaurant_follows_user_restaurant").on(t.userId, t.restaurantId)]);

// Type definitions
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;

export type Restaurant = typeof restaurants.$inferSelect;
export type InsertRestaurant = z.infer<typeof insertRestaurantSchema>;

export type ReviewCriteria = typeof reviewCriteria.$inferSelect;
export type InsertReviewCriteria = typeof reviewCriteria.$inferInsert;

export type Review = typeof reviews.$inferSelect;
export type InsertReview = z.infer<typeof insertReviewSchema>;

export type CriteriaRating = typeof criteriaRatings.$inferSelect;
export type InsertCriteriaRating = z.infer<typeof insertCriteriaRatingSchema>;

export type FeaturedDish = typeof featuredDishes.$inferSelect;
export type InsertFeaturedDish = z.infer<typeof insertFeaturedDishSchema>;

// Extended types for frontend usage
export type RestaurantWithRatings = Restaurant & {
  averageRating: number;
  criteriaRatings: {
    [key: string]: number;
  };
  reviewCount: number;
  distance?: number; // Added during search to show distance from user
};

export type ReviewWithDetails = Review & {
  username: string;
  criteriaRatings: {
    [key: string]: number;
  };
};

// A reported review with its open reports, for the admin queue
export type ReportedReview = {
  review: ReviewWithDetails & { restaurantName: string };
  reports: {
    id: number;
    reason: ReportReason;
    details: string | null;
    reporterUsername: string;
    createdAt: Date;
  }[];
};

export type BlockedUser = { id: number; username: string };

// Pre-defined review criteria IDs for consistent usage
export enum CriteriaIds {
  BROTH = 1,
  MEAT = 2,
  NOODLES = 3,
  GREENS = 4,
  OVERALL = 5
}
