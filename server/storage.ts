import {
  users, 
  type User, 
  type InsertUser,
  restaurants,
  type Restaurant,
  type InsertRestaurant,
  reviews,
  type Review,
  type InsertReview,
  reviewCriteria,
  type ReviewCriteria,
  criteriaRatings,
  type CriteriaRating,
  featuredDishes,
  apiTokens,
  type FeaturedDish,
  type InsertFeaturedDish,
  type RestaurantWithRatings,
  type ReviewWithDetails,
  CriteriaIds
} from "@shared/schema";

import { db } from "./db";
import { eq, and, like, desc, asc, inArray, sql } from "drizzle-orm";
import { createHash, randomBytes } from "crypto";
import session from "express-session";
import connectPg from "connect-pg-simple";
import { pool } from "./db";

export interface IStorage {
  // Session store
  sessionStore: session.Store;
  
  // User methods
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  isUserAdmin(userId: number): Promise<boolean>;
  deleteUser(id: number): Promise<void>;

  // App login tokens
  createApiToken(userId: number): Promise<string>;
  getUserByApiToken(token: string): Promise<User | undefined>;
  deleteApiToken(token: string): Promise<void>;
  updateUser(id: number, data: Partial<Pick<User, "password" | "isAdmin">>): Promise<User | undefined>;
  
  // Restaurant methods
  getAllRestaurants(): Promise<Restaurant[]>;
  getRestaurant(id: number): Promise<Restaurant | undefined>;
  createRestaurant(restaurant: InsertRestaurant): Promise<Restaurant>;
  updateRestaurant(id: number, restaurant: Partial<InsertRestaurant>): Promise<Restaurant | undefined>;
  deleteRestaurant(id: number): Promise<boolean>;
  searchRestaurants(query: string, latitude?: number, longitude?: number): Promise<RestaurantWithRatings[]>;
  getRestaurantsWithRatings(): Promise<RestaurantWithRatings[]>;
  getRestaurantWithRatings(id: number): Promise<RestaurantWithRatings | undefined>;
  getNearbyRestaurants(latitude: number, longitude: number, limit?: number): Promise<RestaurantWithRatings[]>;
  
  // Review methods
  getReviewsForRestaurant(restaurantId: number): Promise<ReviewWithDetails[]>;
  createReview(review: InsertReview, criteriaRatings: { criteriaId: number, rating: number }[]): Promise<Review>;
  
  // Criteria methods
  getAllCriteria(): Promise<ReviewCriteria[]>;
  createReviewCriteria(criteria: { id: number, name: string, description: string }): Promise<ReviewCriteria>;
  
  // Featured dish methods
  getAllFeaturedDishes(): Promise<FeaturedDish[]>;
  createFeaturedDish(dish: InsertFeaturedDish): Promise<FeaturedDish>;
}

// Database-backed storage implementation
export class DatabaseStorage implements IStorage {
  // Initialize session store
  sessionStore: session.Store;
  
  constructor() {
    const PostgresStore = connectPg(session);
    this.sessionStore = new PostgresStore({
      pool,
      createTableIfMissing: true,
      tableName: 'session' // default table name
    });
  }
  
  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }
  
  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(insertUser)
      .returning();
    return user;
  }
  
  async updateUser(id: number, data: Partial<Pick<User, "password" | "isAdmin">>): Promise<User | undefined> {
    const [user] = await db.update(users).set(data).where(eq(users.id, id)).returning();
    return user || undefined;
  }

  // Removes the user and everything tied to them: their reviews and those
  // reviews' ratings, app tokens and login sessions.
  async deleteUser(id: number): Promise<void> {
    await db.transaction(async (tx) => {
      const userReviews = await tx
        .select({ id: reviews.id })
        .from(reviews)
        .where(eq(reviews.userId, id));
      const reviewIds = userReviews.map((r) => r.id);
      if (reviewIds.length > 0) {
        await tx.delete(criteriaRatings).where(inArray(criteriaRatings.reviewId, reviewIds));
        await tx.delete(reviews).where(inArray(reviews.id, reviewIds));
      }
      await tx.delete(apiTokens).where(eq(apiTokens.userId, id));
      await tx.execute(
        sql`DELETE FROM session WHERE (sess::json -> 'passport' ->> 'user')::int = ${id}`,
      );
      await tx.delete(users).where(eq(users.id, id));
    });
  }

  private hashToken(token: string): string {
    return createHash("sha256").update(token).digest("hex");
  }

  async createApiToken(userId: number): Promise<string> {
    const token = randomBytes(32).toString("hex");
    await db.insert(apiTokens).values({ userId, tokenHash: this.hashToken(token) });
    return token;
  }

  async getUserByApiToken(token: string): Promise<User | undefined> {
    const [row] = await db
      .select({ user: users })
      .from(apiTokens)
      .innerJoin(users, eq(apiTokens.userId, users.id))
      .where(eq(apiTokens.tokenHash, this.hashToken(token)));
    return row?.user;
  }

  async deleteApiToken(token: string): Promise<void> {
    await db.delete(apiTokens).where(eq(apiTokens.tokenHash, this.hashToken(token)));
  }

  async isUserAdmin(userId: number): Promise<boolean> {
    const user = await this.getUser(userId);
    return user?.isAdmin ?? false;
  }
  
  // Restaurant methods
  async getAllRestaurants(): Promise<Restaurant[]> {
    return db.select().from(restaurants);
  }
  
  async getRestaurant(id: number): Promise<Restaurant | undefined> {
    const [restaurant] = await db.select().from(restaurants).where(eq(restaurants.id, id));
    return restaurant || undefined;
  }
  
  async createRestaurant(insertRestaurant: InsertRestaurant): Promise<Restaurant> {
    const [restaurant] = await db
      .insert(restaurants)
      .values({
        ...insertRestaurant,
        phoneNumber: insertRestaurant.phoneNumber || null,
        website: insertRestaurant.website || null,
        tags: insertRestaurant.tags || null
      })
      .returning();
    return restaurant;
  }
  
  async updateRestaurant(id: number, updateData: Partial<InsertRestaurant>): Promise<Restaurant | undefined> {
    const [updatedRestaurant] = await db
      .update(restaurants)
      .set(updateData)
      .where(eq(restaurants.id, id))
      .returning();
    return updatedRestaurant || undefined;
  }
  
  async deleteRestaurant(id: number): Promise<boolean> {
    const deleted = await db
      .delete(restaurants)
      .where(eq(restaurants.id, id));
    return true; // drizzle doesn't return count of deleted rows
  }
  
  async searchRestaurants(query: string, latitude?: number, longitude?: number): Promise<RestaurantWithRatings[]> {
    let allRestaurants = await this.getRestaurantsWithRatings();
    
    // Filter by search query
    if (query) {
      const lowerQuery = query.toLowerCase();
      allRestaurants = allRestaurants.filter(
        restaurant => 
          restaurant.name.toLowerCase().includes(lowerQuery) || 
          restaurant.city.toLowerCase().includes(lowerQuery) ||
          restaurant.address.toLowerCase().includes(lowerQuery)
      );
    }
    
    // Add distance if coordinates provided
    if (latitude !== undefined && longitude !== undefined) {
      allRestaurants = allRestaurants.map(restaurant => ({
        ...restaurant,
        distance: this.calculateDistance(
          latitude, 
          longitude, 
          restaurant.latitude, 
          restaurant.longitude
        )
      }));
      
      // Sort by distance
      allRestaurants.sort((a, b) => (a.distance || 0) - (b.distance || 0));
    }
    
    return allRestaurants;
  }
  
  async getRestaurantsWithRatings(): Promise<RestaurantWithRatings[]> {
    const restaurants = await this.getAllRestaurants();
    return Promise.all(restaurants.map(async (restaurant) => {
      const restaurantWithRatings = await this.getRestaurantWithRatings(restaurant.id);
      // This shouldn't happen, but TypeScript requires us to handle it
      if (!restaurantWithRatings) {
        return {
          ...restaurant,
          averageRating: 0,
          criteriaRatings: {},
          reviewCount: 0
        };
      }
      return restaurantWithRatings;
    }));
  }
  
  async getRestaurantWithRatings(id: number): Promise<RestaurantWithRatings | undefined> {
    const restaurant = await this.getRestaurant(id);
    if (!restaurant) return undefined;
    
    const reviews = await this.getReviewsForRestaurant(id);
    
    // Calculate average ratings
    const reviewCount = reviews.length;
    
    if (reviewCount === 0) {
      return {
        ...restaurant,
        averageRating: 0,
        criteriaRatings: {
          [CriteriaIds.BROTH]: 0,
          [CriteriaIds.MEAT]: 0,
          [CriteriaIds.NOODLES]: 0,
          [CriteriaIds.GREENS]: 0,
        },
        reviewCount: 0
      };
    }
    
    // Calculate overall average
    const averageRating = reviews.reduce((sum, review) => sum + review.overallRating, 0) / reviewCount;
    
    // Calculate criteria averages
    const criteriaMap: { [key: number]: number[] } = {};
    
    for (const review of reviews) {
      for (const [criteriaId, rating] of Object.entries(review.criteriaRatings)) {
        const cId = parseInt(criteriaId);
        if (!criteriaMap[cId]) {
          criteriaMap[cId] = [];
        }
        criteriaMap[cId].push(rating);
      }
    }
    
    const criteriaRatings: { [key: string]: number } = {};
    for (const [criteriaId, ratings] of Object.entries(criteriaMap)) {
      criteriaRatings[criteriaId] = ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length;
    }
    
    return {
      ...restaurant,
      averageRating,
      criteriaRatings,
      reviewCount
    };
  }
  
  async getNearbyRestaurants(latitude: number, longitude: number, limit = 5): Promise<RestaurantWithRatings[]> {
    const restaurants = await this.getRestaurantsWithRatings();
    
    // Calculate distance for each restaurant
    const restaurantsWithDistance = restaurants.map(restaurant => ({
      ...restaurant,
      distance: this.calculateDistance(latitude, longitude, restaurant.latitude, restaurant.longitude)
    }));
    
    // Sort by distance and limit results
    return restaurantsWithDistance
      .sort((a, b) => (a.distance || 0) - (b.distance || 0))
      .slice(0, limit);
  }
  
  // Review methods
  async getReviewsForRestaurant(restaurantId: number): Promise<ReviewWithDetails[]> {
    const reviewResults = await db
      .select()
      .from(reviews)
      .where(eq(reviews.restaurantId, restaurantId));
    
    return Promise.all(reviewResults.map(async (review) => {
      // Get the user
      const user = await this.getUser(review.userId);
      const username = user ? user.username : "Anonymous";
      
      // Get criteria ratings
      const ratingResults = await db
        .select()
        .from(criteriaRatings)
        .where(eq(criteriaRatings.reviewId, review.id));
      
      // Build the criteria ratings object
      const criteriaObj: { [key: string]: number } = {};
      for (const rating of ratingResults) {
        criteriaObj[rating.criteriaId] = rating.rating;
      }
      
      return {
        ...review,
        username,
        criteriaRatings: criteriaObj
      };
    }));
  }
  
  async createReview(
    insertReview: InsertReview, 
    ratings: { criteriaId: number, rating: number }[]
  ): Promise<Review> {
    // Create the review
    const [review] = await db
      .insert(reviews)
      .values({
        ...insertReview,
        comment: insertReview.comment || null
      })
      .returning();
    
    // Create criteria ratings
    for (const { criteriaId, rating } of ratings) {
      await db
        .insert(criteriaRatings)
        .values({
          reviewId: review.id,
          criteriaId,
          rating
        });
    }
    
    return review;
  }
  
  // Criteria methods
  async getAllCriteria(): Promise<ReviewCriteria[]> {
    return db.select().from(reviewCriteria);
  }
  
  async createReviewCriteria(criteria: { id: number, name: string, description: string }): Promise<ReviewCriteria> {
    const [result] = await db
      .insert(reviewCriteria)
      .values(criteria)
      .returning();
    return result;
  }
  
  // Featured dish methods
  async getAllFeaturedDishes(): Promise<FeaturedDish[]> {
    return db.select().from(featuredDishes);
  }
  
  async createFeaturedDish(insertDish: InsertFeaturedDish): Promise<FeaturedDish> {
    const [dish] = await db
      .insert(featuredDishes)
      .values({
        ...insertDish,
        tag: insertDish.tag || null
      })
      .returning();
    return dish;
  }
  
  // Helper methods
  private calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    // Simple Haversine formula for calculating distance between coordinates
    const R = 3959; // Earth's radius in miles
    const dLat = this.deg2rad(lat2 - lat1);
    const dLon = this.deg2rad(lon2 - lon1);
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(this.deg2rad(lat1)) * Math.cos(this.deg2rad(lat2)) * 
      Math.sin(dLon/2) * Math.sin(dLon/2); 
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a)); 
    const distance = R * c; // Distance in miles
    return Math.round(distance * 10) / 10; // Round to 1 decimal place
  }
  
  private deg2rad(deg: number): number {
    return deg * (Math.PI/180);
  }
}

export const storage = new DatabaseStorage();