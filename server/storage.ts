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
  type InsertCriteriaRating,
  featuredDishes,
  type FeaturedDish,
  type InsertFeaturedDish,
  type RestaurantWithRatings,
  type ReviewWithDetails,
  CriteriaIds
} from "@shared/schema";

// Storage interface
export interface IStorage {
  // User methods
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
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
  
  // Featured dish methods
  getAllFeaturedDishes(): Promise<FeaturedDish[]>;
  createFeaturedDish(dish: InsertFeaturedDish): Promise<FeaturedDish>;
}

export class MemStorage implements IStorage {
  private users: Map<number, User>;
  private restaurants: Map<number, Restaurant>;
  private reviews: Map<number, Review>;
  private reviewCriteria: Map<number, ReviewCriteria>;
  private criteriaRatings: Map<number, CriteriaRating>;
  private featuredDishes: Map<number, FeaturedDish>;
  
  private userCurrentId: number;
  private restaurantCurrentId: number;
  private reviewCurrentId: number;
  private criteriaCurrentId: number;
  private criteriaRatingCurrentId: number;
  private featuredDishCurrentId: number;

  constructor() {
    this.users = new Map();
    this.restaurants = new Map();
    this.reviews = new Map();
    this.reviewCriteria = new Map();
    this.criteriaRatings = new Map();
    this.featuredDishes = new Map();
    
    this.userCurrentId = 1;
    this.restaurantCurrentId = 1;
    this.reviewCurrentId = 1;
    this.criteriaCurrentId = 1;
    this.criteriaRatingCurrentId = 1;
    this.featuredDishCurrentId = 1;
    
    // Initialize with predefined criteria
    this.initializeDefaultData();
  }

  private initializeDefaultData(): void {
    // Add default criteria
    const defaultCriteria = [
      { id: CriteriaIds.BROTH, name: "Broth", description: "Flavor, richness, and aroma of the broth" },
      { id: CriteriaIds.MEAT, name: "Meat", description: "Quality, tenderness, and quantity of meat" },
      { id: CriteriaIds.NOODLES, name: "Noodles", description: "Texture, cooking, and quantity of noodles" },
      { id: CriteriaIds.GREENS, name: "Greens", description: "Freshness, variety, and quantity of herbs and vegetables" },
      { id: CriteriaIds.OVERALL, name: "Overall", description: "Overall dining experience" }
    ];
    
    for (const criteria of defaultCriteria) {
      this.reviewCriteria.set(criteria.id, {
        ...criteria,
      });
      this.criteriaCurrentId = Math.max(this.criteriaCurrentId, criteria.id + 1);
    }
    
    // Add sample restaurants
    const sampleRestaurants: InsertRestaurant[] = [
      {
        name: "Saigon Bistro",
        address: "123 Main St",
        city: "San Francisco",
        state: "CA",
        zipCode: "94105",
        latitude: 37.7749,
        longitude: -122.4194,
        description: "Authentic Vietnamese cuisine with traditional family recipes.",
        priceLevel: 2,
        imageUrl: "https://images.unsplash.com/photo-1582878826629-29b7ad1cdc43",
        phoneNumber: "(415) 555-1234",
        website: "https://example.com/saigonbistro",
        tags: ["Top Rated"]
      },
      {
        name: "Hanoi House",
        address: "456 Oak St",
        city: "San Francisco",
        state: "CA",
        zipCode: "94107",
        latitude: 37.7833,
        longitude: -122.4167,
        description: "Northern Vietnamese specialties with a focus on traditional pho.",
        priceLevel: 3,
        imageUrl: "https://images.unsplash.com/photo-1576577445504-6af96477db52",
        phoneNumber: "(415) 555-5678",
        website: "https://example.com/hanoihouse",
        tags: ["Best Broth"]
      },
      {
        name: "Pho Express",
        address: "789 Pine St",
        city: "San Francisco",
        state: "CA",
        zipCode: "94108",
        latitude: 37.7915,
        longitude: -122.4089,
        description: "Quick and delicious pho in a casual setting.",
        priceLevel: 1,
        imageUrl: "https://images.unsplash.com/photo-1555126634-323283e090fa",
        phoneNumber: "(415) 555-9012",
        website: "https://example.com/phoexpress",
        tags: ["Best Value"]
      }
    ];
    
    for (const restaurant of sampleRestaurants) {
      this.createRestaurant(restaurant);
    }
    
    // Add sample featured dishes
    const sampleDishes: InsertFeaturedDish[] = [
      {
        name: "Traditional Beef Pho",
        description: "Rich broth simmered for 12+ hours with tender beef slices and rice noodles.",
        imageUrl: "https://images.unsplash.com/photo-1612929633738-8fe44f7ec841",
        tag: "Most Popular",
        rating: 5.0
      },
      {
        name: "Chicken Pho",
        description: "Light and aromatic chicken broth with tender chicken pieces and fresh herbs.",
        imageUrl: "https://images.unsplash.com/photo-1547928576-b822bc410bdf",
        tag: "Healthiest",
        rating: 4.5
      },
      {
        name: "Spicy Brisket Pho",
        description: "Fiery broth with tender brisket, extra chili, and house-made chili oil.",
        imageUrl: "https://images.unsplash.com/photo-1583032015879-e5022cb87c3b",
        tag: "Spiciest",
        rating: 4.0
      },
      {
        name: "Vegetarian Pho",
        description: "Plant-based broth with tofu, mushrooms, and extra vegetables and herbs.",
        imageUrl: "https://images.unsplash.com/photo-1553621043-f607bfbf6640",
        tag: "Plant-Based",
        rating: 3.5
      }
    ];
    
    for (const dish of sampleDishes) {
      this.createFeaturedDish(dish);
    }
  }

  // User methods
  async getUser(id: number): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username.toLowerCase() === username.toLowerCase(),
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = this.userCurrentId++;
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }
  
  // Restaurant methods
  async getAllRestaurants(): Promise<Restaurant[]> {
    return Array.from(this.restaurants.values());
  }
  
  async getRestaurant(id: number): Promise<Restaurant | undefined> {
    return this.restaurants.get(id);
  }
  
  async createRestaurant(insertRestaurant: InsertRestaurant): Promise<Restaurant> {
    const id = this.restaurantCurrentId++;
    const restaurant: Restaurant = { ...insertRestaurant, id };
    this.restaurants.set(id, restaurant);
    return restaurant;
  }
  
  async updateRestaurant(id: number, updateData: Partial<InsertRestaurant>): Promise<Restaurant | undefined> {
    const restaurant = this.restaurants.get(id);
    if (!restaurant) return undefined;
    
    const updatedRestaurant = { ...restaurant, ...updateData };
    this.restaurants.set(id, updatedRestaurant);
    return updatedRestaurant;
  }
  
  async deleteRestaurant(id: number): Promise<boolean> {
    return this.restaurants.delete(id);
  }
  
  async searchRestaurants(query: string, latitude?: number, longitude?: number): Promise<RestaurantWithRatings[]> {
    let restaurants = await this.getRestaurantsWithRatings();
    
    // Filter by search query
    if (query) {
      const lowerQuery = query.toLowerCase();
      restaurants = restaurants.filter(
        restaurant => 
          restaurant.name.toLowerCase().includes(lowerQuery) || 
          restaurant.city.toLowerCase().includes(lowerQuery) ||
          restaurant.address.toLowerCase().includes(lowerQuery)
      );
    }
    
    // Add distance if coordinates provided
    if (latitude !== undefined && longitude !== undefined) {
      restaurants = restaurants.map(restaurant => ({
        ...restaurant,
        distance: this.calculateDistance(
          latitude, 
          longitude, 
          restaurant.latitude, 
          restaurant.longitude
        )
      }));
      
      // Sort by distance
      restaurants.sort((a, b) => (a.distance || 0) - (b.distance || 0));
    }
    
    return restaurants;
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
    const reviewsArray = Array.from(this.reviews.values())
      .filter(review => review.restaurantId === restaurantId);
    
    return Promise.all(reviewsArray.map(async (review) => {
      const user = await this.getUser(review.userId);
      const username = user ? user.username : "Anonymous";
      
      // Get criteria ratings for this review
      const ratings = Array.from(this.criteriaRatings.values())
        .filter(rating => rating.reviewId === review.id);
      
      const criteriaRatings: { [key: string]: number } = {};
      for (const rating of ratings) {
        criteriaRatings[rating.criteriaId] = rating.rating;
      }
      
      return {
        ...review,
        username,
        criteriaRatings
      };
    }));
  }
  
  async createReview(
    insertReview: InsertReview, 
    ratings: { criteriaId: number, rating: number }[]
  ): Promise<Review> {
    // Create the review
    const id = this.reviewCurrentId++;
    const review: Review = { ...insertReview, id };
    this.reviews.set(id, review);
    
    // Create criteria ratings
    for (const { criteriaId, rating } of ratings) {
      const ratingId = this.criteriaRatingCurrentId++;
      const criteriaRating: CriteriaRating = {
        id: ratingId,
        reviewId: id,
        criteriaId,
        rating
      };
      this.criteriaRatings.set(ratingId, criteriaRating);
    }
    
    return review;
  }
  
  // Criteria methods
  async getAllCriteria(): Promise<ReviewCriteria[]> {
    return Array.from(this.reviewCriteria.values());
  }
  
  // Featured dish methods
  async getAllFeaturedDishes(): Promise<FeaturedDish[]> {
    return Array.from(this.featuredDishes.values());
  }
  
  async createFeaturedDish(insertDish: InsertFeaturedDish): Promise<FeaturedDish> {
    const id = this.featuredDishCurrentId++;
    const dish: FeaturedDish = { ...insertDish, id };
    this.featuredDishes.set(id, dish);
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

export const storage = new MemStorage();
