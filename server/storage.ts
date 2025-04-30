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
    
    // Add Seattle area pho restaurants
    const seattleRestaurants: InsertRestaurant[] = [
      {
        name: "Pho Bac Súp Shop",
        address: "1240 S Jackson St",
        city: "Seattle",
        state: "WA",
        zipCode: "98144",
        latitude: 47.5995,
        longitude: -122.3157,
        description: "Modern pho restaurant with a hip vibe, serving authentic Vietnamese beef bone broth made from family recipes.",
        priceLevel: 2,
        imageUrl: "https://images.unsplash.com/photo-1582878826629-29b7ad1cdc43",
        phoneNumber: "(206) 568-0882",
        website: "https://www.thephobac.com",
        tags: ["Top Rated"]
      },
      {
        name: "Phở Hồng",
        address: "4501 University Way NE",
        city: "Seattle",
        state: "WA",
        zipCode: "98105",
        latitude: 47.6623,
        longitude: -122.3132,
        description: "University District favorite serving traditional Vietnamese dishes with an emphasis on delicious pho.",
        priceLevel: 1,
        imageUrl: "https://images.unsplash.com/photo-1583032015879-e5022cb87c3b",
        phoneNumber: "(206) 547-2648",
        website: "https://phohongseattle.com",
        tags: ["Best Value"]
      },
      {
        name: "Pho Than Brothers",
        address: "4207 University Way NE",
        city: "Seattle",
        state: "WA",
        zipCode: "98105",
        latitude: 47.6585,
        longitude: -122.3142,
        description: "A Seattle institution known for their delicious pho and complimentary cream puffs.",
        priceLevel: 1,
        imageUrl: "https://images.unsplash.com/photo-1555126634-323283e090fa",
        phoneNumber: "(206) 632-8989",
        website: "https://thanbrothers.com",
        tags: ["Local Favorite"]
      },
      {
        name: "Ba Bar",
        address: "550 12th Ave",
        city: "Seattle",
        state: "WA",
        zipCode: "98122",
        latitude: 47.6069,
        longitude: -122.3165,
        description: "Upscale Vietnamese street food and craft cocktails with an excellent pho broth made in-house daily.",
        priceLevel: 3,
        imageUrl: "https://images.unsplash.com/photo-1576577445504-6af96477db52",
        phoneNumber: "(206) 328-2030",
        website: "https://babarseattle.com",
        tags: ["Best Broth"]
      },
      {
        name: "Phở Viet Anh",
        address: "372 Roy St",
        city: "Seattle",
        state: "WA",
        zipCode: "98109",
        latitude: 47.6254,
        longitude: -122.3491,
        description: "Family-owned restaurant serving authentic Northern Vietnamese cuisine with fresh ingredients.",
        priceLevel: 2,
        imageUrl: "https://images.unsplash.com/photo-1569336415962-a4bd9f69c871",
        phoneNumber: "(206) 352-2632",
        website: "https://phovietanh.com",
        tags: ["Authentic"]
      },
      {
        name: "Phở Cyclo",
        address: "900 S Jackson St",
        city: "Seattle",
        state: "WA",
        zipCode: "98104",
        latitude: 47.5991,
        longitude: -122.3211,
        description: "Traditional pho with rich broth and generous portions in the heart of the International District.",
        priceLevel: 2,
        imageUrl: "https://images.unsplash.com/photo-1612929633738-8fe44f7ec841",
        phoneNumber: "(206) 623-9949",
        website: "https://phocyclo.com",
        tags: ["Generous Portions"]
      }
    ];
    
    for (const restaurant of seattleRestaurants) {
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
    
    // Add some sample reviews for Seattle restaurants
    const sampleReviews = [
      // Reviews for Pho Bac Súp Shop (ID 1)
      {
        restaurantId: 1,
        userId: 1,
        overallRating: 4.8,
        visitDate: new Date('2024-04-01'),
        comment: "Incredible broth - I could taste the hours of simmering. The meat was tender and the herbs were fresh and abundant. Definitely the best pho I've had in Seattle!",
        criteriaRatings: [
          { criteriaId: CriteriaIds.BROTH, rating: 5 },
          { criteriaId: CriteriaIds.MEAT, rating: 4.5 },
          { criteriaId: CriteriaIds.NOODLES, rating: 4.5 },
          { criteriaId: CriteriaIds.GREENS, rating: 5 }
        ]
      },
      {
        restaurantId: 1,
        userId: 1,
        overallRating: 4.5,
        visitDate: new Date('2024-03-15'),
        comment: "The broth here is on another level - deep, rich, and complex. The modern atmosphere is a bonus. A bit pricey but worth it.",
        criteriaRatings: [
          { criteriaId: CriteriaIds.BROTH, rating: 5 },
          { criteriaId: CriteriaIds.MEAT, rating: 4 },
          { criteriaId: CriteriaIds.NOODLES, rating: 4 },
          { criteriaId: CriteriaIds.GREENS, rating: 4.5 }
        ]
      },
      
      // Reviews for Phở Hồng (ID 2)
      {
        restaurantId: 2,
        userId: 1,
        overallRating: 4.2,
        visitDate: new Date('2024-03-20'),
        comment: "Great value for money. The broth was flavorful, though not quite as rich as some other places. Generous portion size and friendly service.",
        criteriaRatings: [
          { criteriaId: CriteriaIds.BROTH, rating: 4 },
          { criteriaId: CriteriaIds.MEAT, rating: 4 },
          { criteriaId: CriteriaIds.NOODLES, rating: 4.5 },
          { criteriaId: CriteriaIds.GREENS, rating: 4 }
        ]
      },
      
      // Reviews for Pho Than Brothers (ID 3)
      {
        restaurantId: 3,
        userId: 1,
        overallRating: 4.0,
        visitDate: new Date('2024-02-28'),
        comment: "A solid choice for pho in the University District. Fast service and the cream puff dessert is a nice touch. Broth is good but could use a bit more depth.",
        criteriaRatings: [
          { criteriaId: CriteriaIds.BROTH, rating: 3.5 },
          { criteriaId: CriteriaIds.MEAT, rating: 4 },
          { criteriaId: CriteriaIds.NOODLES, rating: 4.5 },
          { criteriaId: CriteriaIds.GREENS, rating: 4 }
        ]
      },
      
      // Reviews for Ba Bar (ID 4)
      {
        restaurantId: 4,
        userId: 1,
        overallRating: 4.7,
        visitDate: new Date('2024-04-10'),
        comment: "Worth every penny for the quality. The broth is exceptional - complex and aromatic. The meat quality is top-notch and the atmosphere is great for dates or special occasions.",
        criteriaRatings: [
          { criteriaId: CriteriaIds.BROTH, rating: 5 },
          { criteriaId: CriteriaIds.MEAT, rating: 5 },
          { criteriaId: CriteriaIds.NOODLES, rating: 4.5 },
          { criteriaId: CriteriaIds.GREENS, rating: 4.5 }
        ]
      }
    ];
    
    // Add each review
    for (const reviewData of sampleReviews) {
      const { restaurantId, userId, overallRating, visitDate, comment, criteriaRatings } = reviewData;
      this.createReview({ 
        restaurantId, 
        userId, 
        overallRating, 
        visitDate, 
        comment 
      }, criteriaRatings);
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
    const restaurant: Restaurant = { 
      ...insertRestaurant, 
      id,
      phoneNumber: insertRestaurant.phoneNumber || null,
      website: insertRestaurant.website || null,
      tags: insertRestaurant.tags || null
    };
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
    const review: Review = { 
      ...insertReview, 
      id,
      comment: insertReview.comment || null
    };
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
    const dish: FeaturedDish = { 
      ...insertDish, 
      id,
      tag: insertDish.tag || null 
    };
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
