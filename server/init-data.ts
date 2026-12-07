import { storage } from './storage';
import { CriteriaIds } from '@shared/schema';
import { randomBytes } from 'crypto';
import { hashPassword, comparePasswords } from './auth';

// Creates (or repairs) the admin account. Its password comes from the
// ADMIN_PASSWORD environment variable; without it the account gets a random
// password nobody knows, so admin login stays disabled until it is set.
async function ensureAdminUser() {
  const adminPassword = process.env.ADMIN_PASSWORD;
  let user = await storage.getUserByUsername("admin");

  if (!user) {
    user = await storage.createUser({
      username: "admin",
      email: process.env.ADMIN_EMAIL || "admin@example.com",
      password: await hashPassword(adminPassword || randomBytes(32).toString("hex")),
    });
    console.log("Created admin user");
  } else {
    const isHashed = user.password.includes(".");
    if (adminPassword && !(await comparePasswords(adminPassword, user.password))) {
      user = (await storage.updateUser(user.id, { password: await hashPassword(adminPassword) }))!;
      console.log("Updated admin password from ADMIN_PASSWORD");
    } else if (!isHashed) {
      // Older versions stored the seed password in plain text.
      user = (await storage.updateUser(user.id, { password: await hashPassword(randomBytes(32).toString("hex")) }))!;
      console.log("Replaced plain-text admin password");
    }
  }

  if (!user.isAdmin) {
    user = (await storage.updateUser(user.id, { isAdmin: true }))!;
  }

  if (!adminPassword) {
    console.warn("ADMIN_PASSWORD is not set: admin login is disabled until you set it and restart.");
  }

  return user;
}

export async function seedDatabase() {
  try {
    console.log("Initializing database with seed data...");
    
    const defaultUser = await ensureAdminUser();
    console.log("Admin user id:", defaultUser.id);

    // Add review criteria
    const criteriaBroth = await storage.getAllCriteria();
    if (criteriaBroth.length === 0) {
      await addDefaultCriteria();
      console.log("Added default review criteria");
    }
    
    // Check if restaurants exist
    const existingRestaurants = await storage.getAllRestaurants();
    if (existingRestaurants.length === 0) {
      await addSeattleRestaurants();
      console.log("Added Seattle restaurants");
    } else {
      console.log("Restaurants already exist, skipping seed");
    }
    
    // Add featured dishes if needed
    const existingDishes = await storage.getAllFeaturedDishes();
    if (existingDishes.length === 0) {
      await addFeaturedDishes();
      console.log("Added featured dishes");
    }
    
    // Sample reviews are written as the admin and read like real visits to
    // real restaurants, so they're only for development. Without
    // SEED_SAMPLE_REVIEWS=true, any that an older version added are removed.
    if (process.env.SEED_SAMPLE_REVIEWS === "true") {
      const restaurant1 = await storage.getRestaurant(1);
      if (restaurant1) {
        const reviews = await storage.getReviewsForRestaurant(1);
        if (reviews.length === 0) {
          await addSampleReviews(defaultUser.id);
          console.log("Added sample reviews");
        }
      }
    } else {
      const removed = await removeSampleReviews(defaultUser.id);
      if (removed > 0) console.log(`Removed ${removed} sample reviews`);
    }
    
    console.log("Database initialization complete!");
  } catch (error) {
    console.error("Error seeding database:", error);
  }
}

async function addDefaultCriteria() {
  // Add criteria for rating pho
  const criteria = [
    { id: CriteriaIds.BROTH, name: "Broth", description: "Flavor, richness, and depth of the broth" },
    { id: CriteriaIds.MEAT, name: "Meat", description: "Quality, tenderness, and quantity of meat" },
    { id: CriteriaIds.NOODLES, name: "Noodles", description: "Texture and quality of the noodles" },
    { id: CriteriaIds.GREENS, name: "Greens", description: "Freshness and variety of herbs and garnishes" },
    { id: CriteriaIds.OVERALL, name: "Overall", description: "Overall experience and satisfaction" }
  ];
  
  for (const criterion of criteria) {
    await storage.createReviewCriteria(criterion);
  }
}

async function addSeattleRestaurants() {
  const seattleRestaurants = [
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
    await storage.createRestaurant(restaurant);
  }
}

async function addFeaturedDishes() {
  const featuredDishes = [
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
  
  for (const dish of featuredDishes) {
    await storage.createFeaturedDish(dish);
  }
}

const sampleReviews = [
  // Reviews for Pho Bac Súp Shop (ID 1)
  {
    restaurantId: 1,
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

async function addSampleReviews(userId: number) {
  for (const reviewData of sampleReviews) {
    const { restaurantId, overallRating, visitDate, comment, criteriaRatings } = reviewData;
    await storage.createReview({ 
      restaurantId, 
      userId, 
      overallRating, 
      visitDate, 
      comment 
    }, criteriaRatings);
  }
}

// Deletes only reviews that match a sample review exactly: same restaurant,
// written by the admin account, with the same text.
async function removeSampleReviews(adminId: number): Promise<number> {
  let removed = 0;
  const restaurantIds = Array.from(new Set(sampleReviews.map((r) => r.restaurantId)));
  for (const restaurantId of restaurantIds) {
    const samples = new Set(
      sampleReviews.filter((r) => r.restaurantId === restaurantId).map((r) => r.comment),
    );
    const reviews = await storage.getReviewsForRestaurant(restaurantId);
    for (const review of reviews) {
      if (review.userId === adminId && review.comment !== null && samples.has(review.comment)) {
        await storage.deleteReview(review.id);
        removed++;
      }
    }
  }
  return removed;
}