import React, { useState, useEffect } from 'react';
import { useRoute, Link } from 'wouter';
import { useQuery } from '@tanstack/react-query';
import { 
  Calendar, 
  ChevronLeft, 
  Clock, 
  MapPin, 
  Phone, 
  Star, 
  Globe, 
  Navigation,
  User 
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { Card, CardContent } from '@/components/ui/card';
import { StarRating } from '@/components/ui/star-rating';
import { RatingBar } from '@/components/ui/rating-bar';
import { ThemedRating } from '@/components/ui/themed-rating';
import MapView from '@/components/map-view';
import ReviewActions from '@/components/review-actions';
import FollowButton from '@/components/follow-button';
import { formatPrice } from '@/lib/utils';
import { apiRequest } from '@/lib/queryClient';
import { directionsUrl, getLocationIfAllowed } from '@/lib/location';
import { CriteriaIds, type RestaurantWithRatings, type ReviewWithDetails } from '@shared/schema';

export default function RestaurantDetails() {
  const [, params] = useRoute('/restaurants/:id');
  const restaurantId = params?.id ? parseInt(params.id) : null;
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | undefined>();
  
  // Fetch restaurant details
  const { data: restaurant, isLoading: isLoadingRestaurant } = useQuery<RestaurantWithRatings>({
    queryKey: [`/api/restaurants/${restaurantId}`],
    enabled: !!restaurantId,
  });
  
  // Fetch reviews for this restaurant
  const { data: reviews, isLoading: isLoadingReviews } = useQuery<ReviewWithDetails[]>({
    queryKey: [`/api/restaurants/${restaurantId}/reviews`],
    enabled: !!restaurantId,
  });
  
  // Other restaurants closest to this one, for "You May Also Like". The
  // nearest result is this restaurant itself, so ask for one extra.
  const { data: nearby } = useQuery<RestaurantWithRatings[]>({
    queryKey: ['/api/restaurants/nearby', restaurant?.latitude, restaurant?.longitude],
    queryFn: async () => {
      const params = new URLSearchParams({
        lat: String(restaurant!.latitude),
        lng: String(restaurant!.longitude),
        limit: '4',
      });
      const res = await apiRequest('GET', `/api/restaurants/nearby?${params}`);
      return res.json();
    },
    enabled: !!restaurant,
  });
  const alsoLike = (nearby ?? []).filter((r) => r.id !== restaurantId).slice(0, 3);
  
  // Show the user on the map only if they've already allowed location;
  // don't prompt just for opening a restaurant.
  useEffect(() => {
    getLocationIfAllowed().then(setUserLocation);
  }, []);
  
  if (!restaurantId) {
    return (
      <div className="container mx-auto px-4 py-12">
        <Card>
          <CardContent className="pt-6">
            <h2 className="text-2xl font-bold">Restaurant Not Found</h2>
            <p className="mt-2">The restaurant you're looking for does not exist.</p>
            <Link href="/">
              <a className="mt-4 inline-block text-primary hover:underline">
                <ChevronLeft className="inline h-4 w-4 mr-1" /> Back to Home
              </a>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }
  
  if (isLoadingRestaurant) {
    return (
      <div className="container mx-auto px-4 py-12">
        <Card>
          <CardContent className="pt-6">
            <h2 className="text-2xl font-bold">Loading Restaurant Details...</h2>
          </CardContent>
        </Card>
      </div>
    );
  }
  
  if (!restaurant) {
    return (
      <div className="container mx-auto px-4 py-12">
        <Card>
          <CardContent className="pt-6">
            <h2 className="text-2xl font-bold">Restaurant Not Found</h2>
            <p className="mt-2">The restaurant you're looking for does not exist.</p>
            <Link href="/">
              <a className="mt-4 inline-block text-primary hover:underline">
                <ChevronLeft className="inline h-4 w-4 mr-1" /> Back to Home
              </a>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }
  
  return (
    <main className="container mx-auto px-4 py-8">
      <div className="mb-4">
        <Link href="/">
          <a className="text-primary hover:text-primary-dark flex items-center">
            <ChevronLeft className="h-4 w-4 mr-1" /> Back to Restaurants
          </a>
        </Link>
      </div>
      
      <div className="bg-white rounded-lg shadow-md overflow-hidden mb-8">
        <div className="bg-primary/5 p-6">
          <div>
            <div className="mb-2 flex flex-wrap gap-2">
              {restaurant.tags && restaurant.tags.map((tag, index) => (
                <span 
                  key={index} 
                  className={`
                    ${tag === 'Top Rated' ? 'bg-primary' : 
                    tag === 'Best Broth' ? 'bg-accent' : 
                    'bg-secondary'} 
                    text-white px-3 py-1 rounded-full text-sm font-medium
                  `}
                >
                  {tag}
                </span>
              ))}
              <span className="bg-white text-neutral-dark px-3 py-1 rounded-full text-sm font-medium">
                {formatPrice(restaurant.priceLevel)}
              </span>
            </div>
            <h1 className="text-3xl md:text-4xl font-heading font-bold mb-2">{restaurant.name}</h1>
            <div className="flex items-center">
              <ThemedRating 
                type="overall"
                value={restaurant.averageRating} 
                readOnly={true}
                size="md"
              />
              <span className="ml-2">({restaurant.reviewCount} reviews)</span>
            </div>
          </div>
        </div>
        
        <div className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
            <div className="flex items-start">
              <MapPin className="h-5 w-5 text-primary mr-2 mt-1" />
              <div>
                <h3 className="font-medium">Address</h3>
                <p className="text-neutral-dark">
                  {restaurant.address}, {restaurant.city}, {restaurant.state} {restaurant.zipCode}
                </p>
                <a
                  href={directionsUrl(restaurant)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1 inline-flex items-center text-primary hover:underline"
                >
                  <Navigation className="mr-1 h-4 w-4" /> Directions
                </a>
              </div>
            </div>
            
            {restaurant.phoneNumber && (
              <div className="flex items-start">
                <Phone className="h-5 w-5 text-primary mr-2 mt-1" />
                <div>
                  <h3 className="font-medium">Phone</h3>
                  <p className="text-neutral-dark">{restaurant.phoneNumber}</p>
                </div>
              </div>
            )}
            
            {restaurant.website && (
              <div className="flex items-start">
                <Globe className="h-5 w-5 text-primary mr-2 mt-1" />
                <div>
                  <h3 className="font-medium">Website</h3>
                  <a 
                    href={restaurant.website} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="text-primary hover:underline"
                  >
                    {restaurant.website.replace(/^https?:\/\/(www\.)?/, '')}
                  </a>
                </div>
              </div>
            )}
          </div>
          
          <Separator className="my-6" />
          
          <div className="mb-6">
            <h2 className="text-2xl font-heading font-bold mb-4">About</h2>
            <p className="text-neutral-dark">{restaurant.description}</p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-6 mb-8">
            <div>
              <h3 className="text-lg font-heading font-medium mb-4">Pho Quality Ratings</h3>
              <div className="space-y-4">
                <ThemedRating 
                  type="broth"
                  label="Broth Flavor" 
                  value={restaurant.criteriaRatings[CriteriaIds.BROTH] || 0} 
                  readOnly={true}
                />
                <ThemedRating 
                  type="meat"
                  label="Meat Quality/Quantity" 
                  value={restaurant.criteriaRatings[CriteriaIds.MEAT] || 0} 
                  readOnly={true}
                />
                <ThemedRating 
                  type="noodles"
                  label="Noodle Quality/Quantity" 
                  value={restaurant.criteriaRatings[CriteriaIds.NOODLES] || 0} 
                  readOnly={true}
                />
                <ThemedRating 
                  type="greens"
                  label="Herbs & Greens" 
                  value={restaurant.criteriaRatings[CriteriaIds.GREENS] || 0} 
                  readOnly={true}
                />
              </div>
            </div>
            
            <div>
              <h3 className="text-lg font-heading font-medium mb-4">Location</h3>
              {restaurant && (
                <MapView
                  restaurants={[restaurant]}
                  userLocation={userLocation}
                  height="h-48"
                  compact
                />
              )}
            </div>
          </div>
          
          <div className="mb-6">
            <h2 className="text-2xl font-heading font-bold mb-4">Reviews ({restaurant.reviewCount})</h2>
            <div className="mb-6 flex flex-wrap items-center gap-3">
              <Button asChild className="bg-primary hover:bg-primary-dark text-white">
                <Link href={`/restaurants/${restaurant.id}/review`}>
                  <Star className="h-4 w-4 mr-2" /> Write a Review
                </Link>
              </Button>
              <FollowButton restaurantId={restaurant.id} restaurantName={restaurant.name} />
            </div>
            
            {isLoadingReviews ? (
              <p>Loading reviews...</p>
            ) : !reviews || reviews.length === 0 ? (
              <div className="bg-neutral-light p-6 rounded-lg text-center">
                <p className="text-lg mb-2">No reviews yet!</p>
                <p className="text-neutral-dark">Be the first to review this restaurant.</p>
              </div>
            ) : (
              <div className="space-y-6">
                {reviews.map((review: ReviewWithDetails) => (
                  <Card key={review.id}>
                    <CardContent className="pt-6">
                      <div className="flex justify-between mb-4">
                        <div className="flex items-center">
                          <User className="h-8 w-8 text-neutral-dark bg-neutral-medium p-1 rounded-full mr-3" />
                          <div>
                            <h4 className="font-medium">{review.username}</h4>
                            <div className="flex items-center text-sm text-neutral-dark">
                              <Calendar className="h-3 w-3 mr-1" />
                              {new Date(review.visitDate).toLocaleDateString()}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          <ThemedRating type="overall" value={review.overallRating} readOnly={true} size="md" />
                          <ReviewActions review={review} />
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-2 gap-x-4 gap-y-2 mb-4">
                        <ThemedRating 
                          type="broth"
                          label="Broth" 
                          value={review.criteriaRatings[CriteriaIds.BROTH] || 0} 
                          readOnly={true}
                          size="sm"
                        />
                        <ThemedRating 
                          type="meat"
                          label="Meat" 
                          value={review.criteriaRatings[CriteriaIds.MEAT] || 0} 
                          readOnly={true}
                          size="sm"
                        />
                        <ThemedRating 
                          type="noodles"
                          label="Noodles" 
                          value={review.criteriaRatings[CriteriaIds.NOODLES] || 0} 
                          readOnly={true}
                          size="sm"
                        />
                        <ThemedRating 
                          type="greens"
                          label="Greens" 
                          value={review.criteriaRatings[CriteriaIds.GREENS] || 0}
                          readOnly={true}
                          size="sm" 
                        />
                      </div>
                      
                      {review.comment && (
                        <p className="text-neutral-dark">{review.comment}</p>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
      
      {alsoLike.length > 0 && (
        <section className="mt-12 mb-8">
          <h2 className="text-2xl font-heading font-bold mb-2 text-center">You May Also Like</h2>
          <p className="text-neutral-dark mb-6 text-center">More pho near {restaurant.name}</p>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {alsoLike.map((other) => (
              <Link
                key={other.id}
                href={`/restaurants/${other.id}`}
                className="block overflow-hidden rounded-lg bg-white shadow-md transition-shadow hover:shadow-lg"
              >
                <img
                  src={other.imageUrl}
                  alt={other.name}
                  className="h-32 w-full object-cover"
                  loading="lazy"
                />
                <div className="p-4">
                  <h3 className="font-heading font-bold">{other.name}</h3>
                  <div className="mt-1 flex items-center justify-between text-sm text-neutral-dark">
                    <span>
                      {other.distance === undefined
                        ? other.city
                        : other.distance < 0.1
                          ? 'Next door'
                          : `${other.distance.toFixed(1)} mi away`}
                    </span>
                    <span className="flex items-center font-medium text-primary">
                      <Star className="mr-1 h-4 w-4" />
                      {other.reviewCount > 0 ? other.averageRating.toFixed(1) : 'New'}
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
