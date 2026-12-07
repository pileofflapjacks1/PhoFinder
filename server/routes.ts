import type { Express, Request, Response } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { z } from "zod";
import { 
  restaurantInputSchema,
  restaurantUpdateSchema,
  insertReviewSchema, 
  insertCriteriaRatingSchema,
  REPORT_REASONS,
  TERMS_VERSION
} from "@shared/schema";
import { setupAuth } from "./auth";
import { setupMapKit } from "./mapkit";
import { notifyUsers } from "./push";
import { REPORT_REASON_TEXT } from "./report-reasons";

export async function registerRoutes(app: Express): Promise<Server> {
  // Set up authentication
  setupAuth(app);
  setupMapKit(app);
  
  // API prefix for all routes
  const API_PREFIX = "/api";
  
  // Middleware to ensure user is authenticated
  const ensureAuthenticated = (req: Request, res: Response, next: Function) => {
    if (req.isAuthenticated()) {
      return next();
    }
    res.status(401).json({ message: "You must be logged in to access this resource" });
  };
  
  // Middleware to ensure user is an admin
  const ensureAdmin = async (req: Request, res: Response, next: Function) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "You must be logged in to access this resource" });
    }
    
    const isAdmin = await storage.isUserAdmin(req.user.id);
    if (!isAdmin) {
      return res.status(403).json({ message: "You don't have permission to access this resource" });
    }
    
    return next();
  };
  
  // Restaurants routes
  app.get(`${API_PREFIX}/restaurants`, async (_req, res) => {
    try {
      const restaurants = await storage.getRestaurantsWithRatings();
      res.json(restaurants);
    } catch (error) {
      console.error("Error getting restaurants:", error);
      res.status(500).json({ message: "Error fetching restaurants" });
    }
  });
  
  app.get(`${API_PREFIX}/restaurants/search`, async (req, res) => {
    try {
      const query = req.query.q as string || "";
      const lat = req.query.lat ? parseFloat(req.query.lat as string) : undefined;
      const lng = req.query.lng ? parseFloat(req.query.lng as string) : undefined;
      
      const restaurants = await storage.searchRestaurants(query, lat, lng);
      res.json(restaurants);
    } catch (error) {
      console.error("Error searching restaurants:", error);
      res.status(500).json({ message: "Error searching restaurants" });
    }
  });
  
  app.get(`${API_PREFIX}/restaurants/nearby`, async (req, res) => {
    try {
      const { lat, lng, limit } = req.query;
      
      if (!lat || !lng) {
        return res.status(400).json({ message: "Latitude and longitude are required" });
      }
      
      const latitude = parseFloat(lat as string);
      const longitude = parseFloat(lng as string);
      const limitValue = limit ? parseInt(limit as string) : 5;
      
      const restaurants = await storage.getNearbyRestaurants(latitude, longitude, limitValue);
      res.json(restaurants);
    } catch (error) {
      console.error("Error getting nearby restaurants:", error);
      res.status(500).json({ message: "Error fetching nearby restaurants" });
    }
  });
  
  app.get(`${API_PREFIX}/restaurants/:id`, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid restaurant ID" });
      }
      
      const restaurant = await storage.getRestaurantWithRatings(id);
      if (!restaurant) {
        return res.status(404).json({ message: "Restaurant not found" });
      }
      
      res.json(restaurant);
    } catch (error) {
      console.error("Error getting restaurant:", error);
      res.status(500).json({ message: "Error fetching restaurant details" });
    }
  });
  
  app.post(`${API_PREFIX}/restaurants`, ensureAdmin, async (req, res) => {
    try {
      const validationResult = restaurantInputSchema.safeParse(req.body);
      
      if (!validationResult.success) {
        return res.status(400).json({ message: validationResult.error.issues[0]?.message ?? "Invalid restaurant data" });
      }
      
      const restaurant = await storage.createRestaurant(validationResult.data);
      res.status(201).json(restaurant);
    } catch (error) {
      console.error("Error creating restaurant:", error);
      res.status(500).json({ message: "Error creating restaurant" });
    }
  });
  
  app.put(`${API_PREFIX}/restaurants/:id`, ensureAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid restaurant ID" });
      }
      
      const validationResult = restaurantUpdateSchema.safeParse(req.body);
      
      if (!validationResult.success) {
        return res.status(400).json({ message: validationResult.error.issues[0]?.message ?? "Invalid restaurant data" });
      }
      
      const restaurant = await storage.updateRestaurant(id, validationResult.data);
      if (!restaurant) {
        return res.status(404).json({ message: "Restaurant not found" });
      }
      
      res.json(restaurant);
    } catch (error) {
      console.error("Error updating restaurant:", error);
      res.status(500).json({ message: "Error updating restaurant" });
    }
  });
  
  app.delete(`${API_PREFIX}/restaurants/:id`, ensureAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid restaurant ID" });
      }
      
      const success = await storage.deleteRestaurant(id);
      if (!success) {
        return res.status(404).json({ message: "Restaurant not found" });
      }
      
      res.json({ message: "Restaurant deleted successfully" });
    } catch (error) {
      console.error("Error deleting restaurant:", error);
      res.status(500).json({ message: "Error deleting restaurant" });
    }
  });
  
  // Reviews routes
  app.get(`${API_PREFIX}/restaurants/:id/reviews`, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid restaurant ID" });
      }
      
      let reviews = await storage.getReviewsForRestaurant(id);

      // Hide reviews by users the viewer blocked, and reviews they reported.
      if (req.user) {
        const { blockedUserIds, reportedReviewIds } = await storage.getHiddenReviewFilter(req.user.id);
        reviews = reviews.filter(
          (review) => !blockedUserIds.has(review.userId) && !reportedReviewIds.has(review.id),
        );
      }

      res.json(reviews);
    } catch (error) {
      console.error("Error getting reviews:", error);
      res.status(500).json({ message: "Error fetching reviews" });
    }
  });
  
  app.post(`${API_PREFIX}/restaurants/:id/reviews`, ensureAuthenticated, async (req, res) => {
    try {
      const restaurantId = parseInt(req.params.id);
      if (isNaN(restaurantId)) {
        return res.status(400).json({ message: "Invalid restaurant ID" });
      }

      const restaurant = await storage.getRestaurant(restaurantId);
      if (!restaurant) {
        return res.status(404).json({ message: "Restaurant not found" });
      }

      // Posting requires agreeing to the current Terms of Use.
      if (req.user!.termsVersion !== TERMS_VERSION) {
        return res.status(403).json({
          message: "Please agree to the Terms of Use before posting a review",
          code: "terms_required",
        });
      }

      // restaurantId comes from the URL and userId from the session, so the
      // client must not supply either. visitDate arrives as a date string.
      const reviewSchema = insertReviewSchema
        .omit({ restaurantId: true, userId: true })
        .extend({
          overallRating: z.number().min(1).max(5),
          visitDate: z.coerce.date(),
          criteriaRatings: z.array(
            z.object({
              criteriaId: z.number(),
              rating: z.number().min(1).max(5)
            })
          )
        });

      const validationResult = reviewSchema.safeParse(req.body);

      if (!validationResult.success) {
        return res.status(400).json({ message: "Invalid review data", errors: validationResult.error });
      }

      const { criteriaRatings, ...reviewData } = validationResult.data;
      
      // Create the review with criteria ratings
      const review = await storage.createReview(
        { ...reviewData, restaurantId, userId: req.user!.id },
        criteriaRatings
      );

      // Tell the restaurant's followers, without waiting for it.
      const author = req.user!;
      storage
        .getNewReviewRecipients(restaurantId, author.id)
        .then((recipients) =>
          notifyUsers(recipients, {
            title: `New review at ${restaurant.name}`,
            body: `${author.username} rated it ${review.overallRating}/5`,
            path: `/restaurants/${restaurantId}`,
          }),
        )
        .catch((error) => console.error("Error notifying followers:", error));
      
      res.status(201).json(review);
    } catch (error) {
      console.error("Error creating review:", error);
      res.status(500).json({ message: "Error creating review" });
    }
  });
  
  // Reporting and blocking. Apple requires both in apps with user-posted content.
  const reportSchema = z.object({
    reason: z.enum(REPORT_REASONS),
    details: z.string().trim().max(500).optional(),
  });

  app.post(`${API_PREFIX}/reviews/:id/report`, ensureAuthenticated, async (req, res) => {
    try {
      const reviewId = parseInt(req.params.id);
      if (isNaN(reviewId)) {
        return res.status(400).json({ message: "Invalid review ID" });
      }

      const parsed = reportSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid report", errors: parsed.error });
      }

      const review = await storage.getReview(reviewId);
      if (!review) {
        return res.status(404).json({ message: "Review not found" });
      }
      if (review.userId === req.user!.id) {
        return res.status(400).json({ message: "You can't report your own review" });
      }

      const isNew = await storage.reportReview(reviewId, req.user!.id, parsed.data.reason, parsed.data.details || null);
      res.status(201).json({ message: "Report received" });

      // Alert admins so reports are handled quickly (Apple expects 24 hours).
      if (isNew) {
        Promise.all([storage.getAdminIds(), storage.getRestaurant(review.restaurantId)])
          .then(([adminIds, restaurant]) =>
            notifyUsers(adminIds, {
              title: "New report",
              body: `A review of ${restaurant?.name ?? "a restaurant"} was reported: ${REPORT_REASON_TEXT[parsed.data.reason]}`,
              path: "/admin",
            }),
          )
          .catch((error) => console.error("Error notifying admins:", error));
      }
    } catch (error) {
      console.error("Error reporting review:", error);
      res.status(500).json({ message: "Error reporting review" });
    }
  });

  app.get(`${API_PREFIX}/user/blocks`, ensureAuthenticated, async (req, res) => {
    try {
      res.json(await storage.getBlockedUsers(req.user!.id));
    } catch (error) {
      console.error("Error getting blocked users:", error);
      res.status(500).json({ message: "Error fetching blocked users" });
    }
  });

  app.post(`${API_PREFIX}/users/:id/block`, ensureAuthenticated, async (req, res) => {
    try {
      const blockedId = parseInt(req.params.id);
      if (isNaN(blockedId)) {
        return res.status(400).json({ message: "Invalid user ID" });
      }
      if (blockedId === req.user!.id) {
        return res.status(400).json({ message: "You can't block yourself" });
      }
      if (!(await storage.getUser(blockedId))) {
        return res.status(404).json({ message: "User not found" });
      }

      await storage.blockUser(req.user!.id, blockedId);
      res.status(201).json({ message: "User blocked" });
    } catch (error) {
      console.error("Error blocking user:", error);
      res.status(500).json({ message: "Error blocking user" });
    }
  });

  app.delete(`${API_PREFIX}/users/:id/block`, ensureAuthenticated, async (req, res) => {
    try {
      const blockedId = parseInt(req.params.id);
      if (isNaN(blockedId)) {
        return res.status(400).json({ message: "Invalid user ID" });
      }

      await storage.unblockUser(req.user!.id, blockedId);
      res.json({ message: "User unblocked" });
    } catch (error) {
      console.error("Error unblocking user:", error);
      res.status(500).json({ message: "Error unblocking user" });
    }
  });

  // Push notifications: devices and followed restaurants
  const deviceSchema = z.object({ token: z.string().regex(/^[0-9a-fA-F]{32,200}$/) });

  app.post(`${API_PREFIX}/devices`, ensureAuthenticated, async (req, res) => {
    try {
      const parsed = deviceSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid device token" });
      }
      await storage.saveDeviceToken(req.user!.id, parsed.data.token);
      res.status(201).json({ message: "Device registered" });
    } catch (error) {
      console.error("Error registering device:", error);
      res.status(500).json({ message: "Error registering device" });
    }
  });

  // Called by the app when logging out, so the device stops getting this
  // user's notifications.
  app.delete(`${API_PREFIX}/devices`, ensureAuthenticated, async (req, res) => {
    try {
      const parsed = deviceSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid device token" });
      }
      await storage.deleteDeviceToken(parsed.data.token, req.user!.id);
      res.json({ message: "Device removed" });
    } catch (error) {
      console.error("Error removing device:", error);
      res.status(500).json({ message: "Error removing device" });
    }
  });

  app.get(`${API_PREFIX}/user/follows`, ensureAuthenticated, async (req, res) => {
    try {
      res.json(await storage.getFollowedRestaurantIds(req.user!.id));
    } catch (error) {
      console.error("Error getting follows:", error);
      res.status(500).json({ message: "Error fetching followed restaurants" });
    }
  });

  app.post(`${API_PREFIX}/restaurants/:id/follow`, ensureAuthenticated, async (req, res) => {
    try {
      const restaurantId = parseInt(req.params.id);
      if (isNaN(restaurantId)) {
        return res.status(400).json({ message: "Invalid restaurant ID" });
      }
      if (!(await storage.getRestaurant(restaurantId))) {
        return res.status(404).json({ message: "Restaurant not found" });
      }
      await storage.followRestaurant(req.user!.id, restaurantId);
      res.status(201).json({ message: "Following" });
    } catch (error) {
      console.error("Error following restaurant:", error);
      res.status(500).json({ message: "Error following restaurant" });
    }
  });

  app.delete(`${API_PREFIX}/restaurants/:id/follow`, ensureAuthenticated, async (req, res) => {
    try {
      const restaurantId = parseInt(req.params.id);
      if (isNaN(restaurantId)) {
        return res.status(400).json({ message: "Invalid restaurant ID" });
      }
      await storage.unfollowRestaurant(req.user!.id, restaurantId);
      res.json({ message: "Unfollowed" });
    } catch (error) {
      console.error("Error unfollowing restaurant:", error);
      res.status(500).json({ message: "Error unfollowing restaurant" });
    }
  });

  // Moderation queue for admins
  app.get(`${API_PREFIX}/admin/reports`, ensureAdmin, async (_req, res) => {
    try {
      res.json(await storage.getOpenReports());
    } catch (error) {
      console.error("Error getting reports:", error);
      res.status(500).json({ message: "Error fetching reports" });
    }
  });

  app.post(`${API_PREFIX}/admin/reviews/:id/dismiss-reports`, ensureAdmin, async (req, res) => {
    try {
      const reviewId = parseInt(req.params.id);
      if (isNaN(reviewId)) {
        return res.status(400).json({ message: "Invalid review ID" });
      }

      await storage.dismissReports(reviewId);
      res.json({ message: "Reports dismissed" });
    } catch (error) {
      console.error("Error dismissing reports:", error);
      res.status(500).json({ message: "Error dismissing reports" });
    }
  });

  app.delete(`${API_PREFIX}/admin/reviews/:id`, ensureAdmin, async (req, res) => {
    try {
      const reviewId = parseInt(req.params.id);
      if (isNaN(reviewId)) {
        return res.status(400).json({ message: "Invalid review ID" });
      }
      if (!(await storage.getReview(reviewId))) {
        return res.status(404).json({ message: "Review not found" });
      }

      await storage.deleteReview(reviewId);
      res.json({ message: "Review removed" });
    } catch (error) {
      console.error("Error removing review:", error);
      res.status(500).json({ message: "Error removing review" });
    }
  });

  // Criteria routes
  app.get(`${API_PREFIX}/criteria`, async (_req, res) => {
    try {
      const criteria = await storage.getAllCriteria();
      res.json(criteria);
    } catch (error) {
      console.error("Error getting criteria:", error);
      res.status(500).json({ message: "Error fetching criteria" });
    }
  });
  
  // Featured dishes routes
  app.get(`${API_PREFIX}/featured-dishes`, async (_req, res) => {
    try {
      const dishes = await storage.getAllFeaturedDishes();
      res.json(dishes);
    } catch (error) {
      console.error("Error getting featured dishes:", error);
      res.status(500).json({ message: "Error fetching featured dishes" });
    }
  });
  
  // Admin routes
  app.get(`${API_PREFIX}/admin/check`, ensureAuthenticated, async (req, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: "Not authenticated" });
      }
      const isAdmin = await storage.isUserAdmin(req.user.id);
      res.json({ isAdmin });
    } catch (error) {
      console.error("Error checking admin status:", error);
      res.status(500).json({ message: "Error checking admin status" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
