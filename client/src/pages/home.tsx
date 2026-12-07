import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useLocation } from 'wouter';
import { MapPin, Star } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { StarRating } from '@/components/ui/star-rating';
import RestaurantCard from '@/components/restaurant-card';
import MapView from '@/components/map-view';
import SearchFilters from '@/components/search-filters';
import { getCurrentLocation } from '@/lib/utils';
import { CriteriaIds, type RestaurantWithRatings, type FeaturedDish } from '@shared/schema';
import { NoodlePattern } from '@/assets/patterns';

export default function Home() {
  const [location, setLocation] = useLocation();
  const [searchParams] = useState(() => new URLSearchParams(window.location.search));
  
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | undefined>();
  const [sortBy, setSortBy] = useState<string>(searchParams.get('sort') || 'rating');
  const [criteriaFilter, setCriteriaFilter] = useState<string>(searchParams.get('criteria') || 'all');
  const [priceFilter, setPriceFilter] = useState<string>(searchParams.get('price') || 'all');
  const [filteredRestaurants, setFilteredRestaurants] = useState<RestaurantWithRatings[]>([]);
  
  // Get the query parameter from the URL
  const searchQuery = searchParams.get('q') || '';
  const nearbyParam = searchParams.get('nearby');
  
  // If nearbyParam is set, try to get user's location
  useEffect(() => {
    if (nearbyParam === 'true') {
      handleGetUserLocation();
    }
  }, [nearbyParam]);
  
  // Fetch restaurants from API
  const { data: restaurants, isLoading: isLoadingRestaurants } = useQuery<RestaurantWithRatings[]>({
    queryKey: ['/api/restaurants'],
  });
  
  // Fetch featured dishes from API
  const { data: featuredDishes, isLoading: isLoadingDishes } = useQuery<FeaturedDish[]>({
    queryKey: ['/api/featured-dishes'],
  });
  
  // Filter and sort restaurants when data changes
  useEffect(() => {
    if (!restaurants) return;
    
    // Start with all restaurants
    let filtered = [...restaurants];
    
    // Apply search filter if query exists
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        restaurant => 
          restaurant.name.toLowerCase().includes(query) || 
          restaurant.city.toLowerCase().includes(query) ||
          restaurant.address.toLowerCase().includes(query)
      );
    }
    
    // Apply criteria filter
    if (criteriaFilter !== 'all') {
      const criteriaMap: Record<string, number> = {
        'broth': CriteriaIds.BROTH,
        'meat': CriteriaIds.MEAT,
        'noodles': CriteriaIds.NOODLES,
        'greens': CriteriaIds.GREENS,
      };
      
      const criteriaId = criteriaMap[criteriaFilter];
      
      if (criteriaId) {
        // Sort by the specific criteria rating
        filtered.sort((a, b) => 
          (b.criteriaRatings[criteriaId] || 0) - (a.criteriaRatings[criteriaId] || 0)
        );
      }
    } else {
      // Apply general sort
      switch (sortBy) {
        case 'rating':
          filtered.sort((a, b) => b.averageRating - a.averageRating);
          break;
        case 'name':
          filtered.sort((a, b) => a.name.localeCompare(b.name));
          break;
        case 'distance':
          // Only apply if user location is available
          if (userLocation) {
            // Already sorted by the API when location is provided
          } else {
            // Default to rating sort if no location
            filtered.sort((a, b) => b.averageRating - a.averageRating);
          }
          break;
      }
    }
    
    // Apply price filter
    if (priceFilter !== 'all') {
      const price = parseInt(priceFilter);
      filtered = filtered.filter(restaurant => restaurant.priceLevel === price);
    }
    
    setFilteredRestaurants(filtered);
  }, [restaurants, searchQuery, sortBy, criteriaFilter, priceFilter, userLocation]);
  
  // Handle getting user location
  const handleGetUserLocation = async () => {
    try {
      const position = await getCurrentLocation();
      const location = {
        lat: position.coords.latitude,
        lng: position.coords.longitude
      };
      setUserLocation(location);
    } catch (error) {
      console.error('Error getting current location:', error);
    }
  };
  
  // Update URL when filters change
  useEffect(() => {
    const params = new URLSearchParams();
    if (searchQuery) params.set('q', searchQuery);
    if (sortBy !== 'rating') params.set('sort', sortBy);
    if (criteriaFilter !== 'all') params.set('criteria', criteriaFilter);
    if (priceFilter !== 'all') params.set('price', priceFilter);
    if (userLocation) params.set('nearby', 'true');
    
    const newUrl = params.toString() ? `/?${params.toString()}` : '/';
    if (location !== newUrl) {
      setLocation(newUrl, { replace: true });
    }
  }, [sortBy, criteriaFilter, priceFilter, userLocation, searchQuery]);
  
  return (
    <div className="noodle-pattern">
      {/* Hero Section */}
      <section className="relative bg-cover bg-center h-80" style={{ backgroundImage: "url('https://images.unsplash.com/photo-1504674900247-0877df9cc836?ixlib=rb-1.2.1&auto=format&fit=crop&w=1350&q=80')" }}>
        <div className="absolute inset-0 bg-black bg-opacity-50"></div>
        <div className="container mx-auto px-4 h-full flex flex-col justify-center items-center relative z-10 text-center">
          <h2 className="font-heading font-bold text-3xl md:text-4xl lg:text-5xl text-white mb-4">
            Discover the Best Phở in Town
          </h2>
          <p className="text-white text-lg md:text-xl mb-8 max-w-2xl">
            Find and rate authentic Vietnamese pho based on broth, noodles, meat, and more.
          </p>
          <div className="flex flex-col md:flex-row space-y-4 md:space-y-0 md:space-x-4">
            <Button 
              size="lg"
              className="bg-primary hover:bg-primary-dark text-white"
              onClick={handleGetUserLocation}
            >
              <MapPin className="mr-2 h-5 w-5" /> Find Nearby Restaurants
            </Button>
            <Button 
              size="lg"
              variant="outline"
              className="bg-white hover:bg-neutral-medium text-neutral-dark"
              onClick={() => {
                setSortBy('rating');
                setCriteriaFilter('all');
                setPriceFilter('all');
                setLocation('/?sort=rating');
              }}
            >
              <Star className="mr-2 h-5 w-5" /> Browse Top Rated
            </Button>
          </div>
        </div>
      </section>
      
      {/* Filters */}
      <SearchFilters 
        totalResults={filteredRestaurants?.length || 0}
        sortBy={sortBy}
        onSortChange={setSortBy}
        criteriaFilter={criteriaFilter}
        onCriteriaChange={setCriteriaFilter}
        priceFilter={priceFilter}
        onPriceChange={setPriceFilter}
      />
      
      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        <div className="flex flex-col lg:flex-row gap-8">
          {/* Restaurant List */}
          <div className="w-full lg:w-3/5">
            <div className="mb-6 flex justify-between items-center">
              <h2 className="font-heading font-bold text-2xl">
                {searchQuery 
                  ? `Search Results for "${searchQuery}"` 
                  : criteriaFilter !== 'all'
                    ? `Best ${criteriaFilter.charAt(0).toUpperCase() + criteriaFilter.slice(1)} Pho`
                    : "Top Pho Restaurants"}
              </h2>
            </div>
            
            {isLoadingRestaurants ? (
              <div className="bg-white p-8 rounded-lg shadow text-center">
                <p className="text-lg">Loading restaurants...</p>
              </div>
            ) : filteredRestaurants.length === 0 ? (
              <div className="bg-white p-8 rounded-lg shadow text-center">
                <p className="text-lg">No restaurants found matching your criteria.</p>
                <Button 
                  onClick={() => {
                    setSortBy('rating');
                    setCriteriaFilter('all');
                    setPriceFilter('all');
                    setLocation('/');
                  }}
                  className="mt-4"
                >
                  Clear Filters
                </Button>
              </div>
            ) : (
              <>
                {filteredRestaurants.map(restaurant => (
                  <RestaurantCard key={restaurant.id} restaurant={restaurant} />
                ))}
                
                {filteredRestaurants.length > 5 && (
                  <div className="mt-6 flex justify-center">
                    <Button 
                      variant="outline"
                      className="border border-primary text-primary hover:bg-primary hover:text-white"
                    >
                      Load More Restaurants
                    </Button>
                  </div>
                )}
              </>
            )}
          </div>
          
          {/* Map Section */}
          <div className="w-full lg:w-2/5">
            <MapView 
              restaurants={filteredRestaurants}
              userLocation={userLocation}
              onLocationChange={setUserLocation}
              className="sticky top-4"
            />
          </div>
        </div>
      </main>
      
      {/* Featured Section */}
      {!isLoadingDishes && featuredDishes && featuredDishes.length > 0 && (
        <section className="bg-neutral-medium py-12">
          <div className="container mx-auto px-4">
            <h2 className="font-heading font-bold text-2xl text-center mb-8">Featured Pho Experiences</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {featuredDishes.map((dish: FeaturedDish) => (
                <div key={dish.id} className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow">
                  <div className="h-48">
                    <img 
                      src={dish.imageUrl}
                      alt={dish.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-4">
                    <h3 className="font-heading font-bold text-lg mb-2">{dish.name}</h3>
                    <p className="text-sm text-neutral-dark mb-3">
                      {dish.description}
                    </p>
                    <div className="flex justify-between items-center">
                      <StarRating rating={dish.rating} />
                      <span className={`${
                        dish.tag === 'Most Popular' ? 'text-primary' :
                        dish.tag === 'Healthiest' ? 'text-secondary' :
                        dish.tag === 'Spiciest' ? 'text-accent-dark' :
                        'text-secondary'
                      } font-medium`}>
                        {dish.tag}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
      
      {/* Add Review Promo */}
      <section className="container mx-auto px-4 py-12">
        <div className="bg-white rounded-lg shadow-lg overflow-hidden">
          <div className="md:flex">
            <div className="md:w-1/2 p-8">
              <h2 className="font-heading font-bold text-2xl mb-4">Share Your Pho Experience</h2>
              <p className="text-neutral-dark mb-6">
                Help others discover great pho by sharing your detailed reviews. Rate each aspect of your pho experience and contribute to our growing community.
              </p>
              
              <div className="space-y-4 mb-6">
                <div>
                  <label className="block text-neutral-dark font-medium mb-2">Broth Flavor Rating</label>
                  <input type="range" min="1" max="5" value="4" className="rating-input w-full" readOnly />
                  <div className="flex justify-between text-sm text-neutral-dark">
                    <span>Poor</span>
                    <span>Excellent</span>
                  </div>
                </div>
                
                <div>
                  <label className="block text-neutral-dark font-medium mb-2">Meat Quantity & Quality</label>
                  <input type="range" min="1" max="5" value="3" className="rating-input w-full" readOnly />
                  <div className="flex justify-between text-sm text-neutral-dark">
                    <span>Poor</span>
                    <span>Excellent</span>
                  </div>
                </div>
                
                <div>
                  <label className="block text-neutral-dark font-medium mb-2">Noodle Quality</label>
                  <input type="range" min="1" max="5" value="5" className="rating-input w-full" readOnly />
                  <div className="flex justify-between text-sm text-neutral-dark">
                    <span>Poor</span>
                    <span>Excellent</span>
                  </div>
                </div>
              </div>
              
              <Button 
                className="bg-primary hover:bg-primary-dark text-white font-medium"
                size="lg"
                onClick={() => {
                  // Navigate to the first restaurant's review page for demo
                  if (filteredRestaurants.length > 0) {
                    setLocation(`/restaurants/${filteredRestaurants[0].id}/review`);
                  } else {
                    setLocation('/restaurants/1/review');
                  }
                }}
              >
                <svg className="w-5 h-5 mr-2" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                </svg>
                Write Full Review
              </Button>
            </div>
            
            <div className="md:w-1/2 bg-cover bg-center" style={{ backgroundImage: "url('https://images.unsplash.com/photo-1576577446746-03667d546cda?ixlib=rb-1.2.1&auto=format&fit=crop&w=600&q=80')" }}>
              <div className="h-full bg-primary bg-opacity-25 p-8 flex items-center justify-center">
                <div className="bg-white bg-opacity-90 p-6 rounded-lg shadow-lg max-w-sm text-center">
                  <div className="text-primary text-5xl mb-3">
                    <Star className="h-12 w-12 mx-auto" />
                  </div>
                  <h3 className="font-heading font-bold text-xl mb-2">Earn Reputation Points</h3>
                  <p className="text-neutral-dark">
                    Your detailed reviews help others and earn you points towards exclusive perks and recognition.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
