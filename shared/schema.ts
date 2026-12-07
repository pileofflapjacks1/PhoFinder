import { pgTable, text, serial, integer, boolean, doublePrecision, timestamp } from "drizzle-orm/pg-core";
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
});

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

// Pre-defined review criteria IDs for consistent usage
export enum CriteriaIds {
  BROTH = 1,
  MEAT = 2,
  NOODLES = 3,
  GREENS = 4,
  OVERALL = 5
}
