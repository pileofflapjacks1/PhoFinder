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
  reviewReports,
  userBlocks,
  deviceTokens,
  restaurantFollows,
  type ReportReason,
  type ReportedReview,
  type BlockedUser,
  type FeaturedDish,
  type InsertFeaturedDish,
  type RestaurantWithRatings,
  type ReviewWithDetails,
  CriteriaIds
} from "@shared/schema";

import { db } from "./db";
import { eq, and, or, like, desc, asc, inArray, sql } from "drizzle-orm";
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
  updateUser(id: number, data: Partial<Pick<User, "password" | "isAdmin" | "termsVersion" | "termsAcceptedAt">>): Promise<User | undefined>;
  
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
  
  getReview(id: number): Promise<Review | undefined>;
  deleteReview(id: number): Promise<void>;

  // Reporting and blocking
  reportReview(reviewId: number, reporterId: number, reason: ReportReason, details: string | null): Promise<boolean>;
  getOpenReports(): Promise<ReportedReview[]>;
  dismissReports(reviewId: number): Promise<void>;
  blockUser(blockerId: number, blockedId: number): Promise<void>;
  unblockUser(blockerId: number, blockedId: number): Promise<void>;
  getBlockedUsers(blockerId: number): Promise<BlockedUser[]>;
  getHiddenReviewFilter(viewerId: number): Promise<{ blockedUserIds: Set<number>; reportedReviewIds: Set<number> }>;

  // Push notifications
  saveDeviceToken(userId: number, token: string): Promise<void>;
  deleteDeviceToken(token: string, userId?: number): Promise<void>;
  getDeviceTokens(userIds: number[]): Promise<string[]>;
  followRestaurant(userId: number, restaurantId: number): Promise<void>;
  unfollowRestaurant(userId: number, restaurantId: number): Promise<void>;
  getFollowedRestaurantIds(userId: number): Promise<number[]>;
  getNewReviewRecipients(restaurantId: number, authorId: number): Promise<number[]>;
  getAdminIds(): Promise<number[]>;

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
  
  async updateUser(id: number, data: Partial<Pick<User, "password" | "isAdmin" | "termsVersion" | "termsAcceptedAt">>): Promise<User | undefined> {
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
      await tx.delete(reviewReports).where(
        reviewIds.length > 0
          ? or(eq(reviewReports.reporterId, id), inArray(reviewReports.reviewId, reviewIds))
          : eq(reviewReports.reporterId, id),
      );
      await tx.delete(userBlocks).where(
        or(eq(userBlocks.blockerId, id), eq(userBlocks.blockedId, id)),
      );
      await tx.delete(deviceTokens).where(eq(deviceTokens.userId, id));
      await tx.delete(restaurantFollows).where(eq(restaurantFollows.userId, id));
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
  
  async getReview(id: number): Promise<Review | undefined> {
    const [review] = await db.select().from(reviews).where(eq(reviews.id, id));
    return review || undefined;
  }

  // Removes a review and its ratings; its reports are kept, marked "removed".
  async deleteReview(id: number): Promise<void> {
    await db.transaction(async (tx) => {
      await tx.delete(criteriaRatings).where(eq(criteriaRatings.reviewId, id));
      await tx.delete(reviews).where(eq(reviews.id, id));
      await tx
        .update(reviewReports)
        .set({ status: "removed" })
        .where(and(eq(reviewReports.reviewId, id), eq(reviewReports.status, "open")));
    });
  }

  // Reporting the same review twice keeps the first report. Returns whether
  // this was a new report.
  async reportReview(reviewId: number, reporterId: number, reason: ReportReason, details: string | null): Promise<boolean> {
    const inserted = await db
      .insert(reviewReports)
      .values({ reviewId, reporterId, reason, details })
      .onConflictDoNothing()
      .returning({ id: reviewReports.id });
    return inserted.length > 0;
  }

  async getOpenReports(): Promise<ReportedReview[]> {
    const rows = await db
      .select({
        report: reviewReports,
        reporterUsername: users.username,
        review: reviews,
        restaurantName: restaurants.name,
      })
      .from(reviewReports)
      .innerJoin(reviews, eq(reviewReports.reviewId, reviews.id))
      .innerJoin(restaurants, eq(reviews.restaurantId, restaurants.id))
      .leftJoin(users, eq(reviewReports.reporterId, users.id))
      .where(eq(reviewReports.status, "open"))
      .orderBy(asc(reviewReports.createdAt));

    const byReview = new Map<number, ReportedReview>();
    for (const row of rows) {
      let entry = byReview.get(row.review.id);
      if (!entry) {
        const author = await this.getUser(row.review.userId);
        const ratings = await db
          .select()
          .from(criteriaRatings)
          .where(eq(criteriaRatings.reviewId, row.review.id));
        entry = {
          review: {
            ...row.review,
            username: author?.username ?? "Deleted user",
            restaurantName: row.restaurantName,
            criteriaRatings: Object.fromEntries(ratings.map((r) => [r.criteriaId, r.rating])),
          },
          reports: [],
        };
        byReview.set(row.review.id, entry);
      }
      entry.reports.push({
        id: row.report.id,
        reason: row.report.reason as ReportReason,
        details: row.report.details,
        reporterUsername: row.reporterUsername ?? "Deleted user",
        createdAt: row.report.createdAt,
      });
    }
    return Array.from(byReview.values());
  }

  async dismissReports(reviewId: number): Promise<void> {
    await db
      .update(reviewReports)
      .set({ status: "dismissed" })
      .where(and(eq(reviewReports.reviewId, reviewId), eq(reviewReports.status, "open")));
  }

  async blockUser(blockerId: number, blockedId: number): Promise<void> {
    await db.insert(userBlocks).values({ blockerId, blockedId }).onConflictDoNothing();
  }

  async unblockUser(blockerId: number, blockedId: number): Promise<void> {
    await db
      .delete(userBlocks)
      .where(and(eq(userBlocks.blockerId, blockerId), eq(userBlocks.blockedId, blockedId)));
  }

  async getBlockedUsers(blockerId: number): Promise<BlockedUser[]> {
    return db
      .select({ id: users.id, username: users.username })
      .from(userBlocks)
      .innerJoin(users, eq(userBlocks.blockedId, users.id))
      .where(eq(userBlocks.blockerId, blockerId))
      .orderBy(asc(users.username));
  }

  // Reviews a viewer shouldn't see: those by users they blocked, and those
  // they reported (even if an admin decided to keep the review).
  async getHiddenReviewFilter(viewerId: number) {
    const blocks = await db
      .select({ id: userBlocks.blockedId })
      .from(userBlocks)
      .where(eq(userBlocks.blockerId, viewerId));
    const reports = await db
      .select({ id: reviewReports.reviewId })
      .from(reviewReports)
      .where(eq(reviewReports.reporterId, viewerId));
    return {
      blockedUserIds: new Set(blocks.map((b) => b.id)),
      reportedReviewIds: new Set(reports.map((r) => r.id)),
    };
  }

  // A device token moves to whoever logs in on that device.
  async saveDeviceToken(userId: number, token: string): Promise<void> {
    await db
      .insert(deviceTokens)
      .values({ userId, token })
      .onConflictDoUpdate({ target: deviceTokens.token, set: { userId, createdAt: new Date() } });
  }

  async deleteDeviceToken(token: string, userId?: number): Promise<void> {
    await db
      .delete(deviceTokens)
      .where(
        userId === undefined
          ? eq(deviceTokens.token, token)
          : and(eq(deviceTokens.token, token), eq(deviceTokens.userId, userId)),
      );
  }

  async getDeviceTokens(userIds: number[]): Promise<string[]> {
    if (userIds.length === 0) return [];
    const rows = await db
      .select({ token: deviceTokens.token })
      .from(deviceTokens)
      .where(inArray(deviceTokens.userId, userIds));
    return rows.map((r) => r.token);
  }

  async followRestaurant(userId: number, restaurantId: number): Promise<void> {
    await db.insert(restaurantFollows).values({ userId, restaurantId }).onConflictDoNothing();
  }

  async unfollowRestaurant(userId: number, restaurantId: number): Promise<void> {
    await db
      .delete(restaurantFollows)
      .where(and(eq(restaurantFollows.userId, userId), eq(restaurantFollows.restaurantId, restaurantId)));
  }

  async getFollowedRestaurantIds(userId: number): Promise<number[]> {
    const rows = await db
      .select({ id: restaurantFollows.restaurantId })
      .from(restaurantFollows)
      .where(eq(restaurantFollows.userId, userId));
    return rows.map((r) => r.id);
  }

  // Followers of a restaurant to tell about a new review: not the author, and
  // not anyone who has blocked the author.
  async getNewReviewRecipients(restaurantId: number, authorId: number): Promise<number[]> {
    const followers = await db
      .select({ id: restaurantFollows.userId })
      .from(restaurantFollows)
      .where(eq(restaurantFollows.restaurantId, restaurantId));
    const blockedBy = await db
      .select({ id: userBlocks.blockerId })
      .from(userBlocks)
      .where(eq(userBlocks.blockedId, authorId));
    const exclude = new Set([authorId, ...blockedBy.map((b) => b.id)]);
    return followers.map((f) => f.id).filter((id) => !exclude.has(id));
  }

  async getAdminIds(): Promise<number[]> {
    const rows = await db.select({ id: users.id }).from(users).where(eq(users.isAdmin, true));
    return rows.map((r) => r.id);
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