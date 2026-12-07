import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { MapPin, Navigation, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { StarRating } from '@/components/ui/star-rating';
import { Link } from 'wouter';
import { getCurrentLocation, getDistanceText, mapStyles } from '@/lib/utils';
import { type RestaurantWithRatings } from '@shared/schema';

interface MapViewProps {
  restaurants: RestaurantWithRatings[];
  userLocation?: { lat: number; lng: number };
  onLocationChange?: (location: { lat: number; lng: number }) => void;
  height?: string;
  className?: string;
}

export default function MapView({
  restaurants,
  userLocation,
  onLocationChange,
  height = 'h-96',
  className = '',
}: MapViewProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const googleMapRef = useRef<google.maps.Map | null>(null);
  const markersRef = useRef<google.maps.Marker[]>([]);
  const [mapLoaded, setMapLoaded] = useState(false);
  const [selectedRestaurant, setSelectedRestaurant] = useState<RestaurantWithRatings | null>(null);
  const infoWindowRef = useRef<google.maps.InfoWindow | null>(null);
  
  // Load nearby restaurants when user location is available
  const { data: nearbyRestaurants } = useQuery<RestaurantWithRatings[]>({
    queryKey: ['/api/restaurants/nearby', userLocation?.lat, userLocation?.lng],
    // The default query function only fetches queryKey[0], which would drop
    // the coordinates, so build the URL here.
    queryFn: async () => {
      const params = new URLSearchParams({
        lat: String(userLocation!.lat),
        lng: String(userLocation!.lng),
        limit: '3',
      });
      const res = await fetch(`/api/restaurants/nearby?${params}`, { credentials: 'include' });
      if (!res.ok) throw new Error(`${res.status}: ${await res.text()}`);
      return res.json();
    },
    enabled: !!userLocation?.lat && !!userLocation?.lng,
  });
  
  // Initialize map when the component mounts
  useEffect(() => {
    // Check if the Google Maps script is already loaded
    if (window.google && window.google.maps) {
      initializeMap();
    } else {
      // Load the Google Maps script
      const script = document.createElement('script');
      script.src = `https://maps.googleapis.com/maps/api/js?key=${import.meta.env.VITE_GOOGLE_MAPS_API_KEY || ''}&libraries=places`;
      script.async = true;
      script.defer = true;
      script.onload = initializeMap;
      document.head.appendChild(script);
    }
    
    return () => {
      // Clean up markers when component unmounts
      if (markersRef.current) {
        markersRef.current.forEach(marker => marker.setMap(null));
        markersRef.current = [];
      }
    };
  }, []);
  
  // Initialize the map
  const initializeMap = () => {
    if (!mapRef.current) return;
    
    const defaultCenter = { lat: 37.7749, lng: -122.4194 }; // San Francisco
    
    googleMapRef.current = new google.maps.Map(mapRef.current, {
      zoom: 12,
      center: userLocation || defaultCenter,
      styles: mapStyles,
      mapTypeControl: false,
      fullscreenControl: false,
      streetViewControl: false,
    });
    
    infoWindowRef.current = new google.maps.InfoWindow();
    
    setMapLoaded(true);
  };
  
  // Update map when restaurants or user location changes
  useEffect(() => {
    if (!mapLoaded || !googleMapRef.current) return;
    
    // Clear existing markers
    markersRef.current.forEach(marker => marker.setMap(null));
    markersRef.current = [];
    
    // Add restaurant markers
    restaurants.forEach(restaurant => {
      const position = { lat: restaurant.latitude, lng: restaurant.longitude };
      const marker = new google.maps.Marker({
        position,
        map: googleMapRef.current,
        title: restaurant.name,
        icon: {
          path: google.maps.SymbolPath.CIRCLE,
          fillColor: '#D42E12',
          fillOpacity: 1,
          strokeWeight: 0,
          scale: 10,
        },
        animation: google.maps.Animation.DROP,
      });
      
      marker.addListener('click', () => {
        if (infoWindowRef.current) {
          setSelectedRestaurant(restaurant);
          infoWindowRef.current.setContent(`
            <div class="p-2">
              <h3 class="font-bold">${restaurant.name}</h3>
              <p>${restaurant.address}</p>
            </div>
          `);
          infoWindowRef.current.open(googleMapRef.current, marker);
        }
      });
      
      markersRef.current.push(marker);
    });
    
    // Add user location marker if available
    if (userLocation) {
      const userMarker = new google.maps.Marker({
        position: userLocation,
        map: googleMapRef.current,
        title: 'Your Location',
        icon: {
          path: google.maps.SymbolPath.CIRCLE,
          fillColor: '#276749',
          fillOpacity: 1,
          strokeWeight: 0,
          scale: 8,
        },
        zIndex: 1000,
      });
      
      markersRef.current.push(userMarker);
      
      // Center map on user location
      googleMapRef.current.setCenter(userLocation);
    }
    
    // Fit bounds to include all markers if we have multiple restaurants
    if (restaurants.length > 1) {
      const bounds = new google.maps.LatLngBounds();
      markersRef.current.forEach(marker => {
        bounds.extend(marker.getPosition()!);
      });
      googleMapRef.current.fitBounds(bounds);
    } else if (restaurants.length === 1) {
      // If only one restaurant, center on it
      googleMapRef.current.setCenter({
        lat: restaurants[0].latitude,
        lng: restaurants[0].longitude
      });
      googleMapRef.current.setZoom(15);
    }
  }, [restaurants, userLocation, mapLoaded]);
  
  // Get user current location
  const handleGetCurrentLocation = useCallback(async () => {
    try {
      const position = await getCurrentLocation();
      const location = {
        lat: position.coords.latitude,
        lng: position.coords.longitude
      };
      
      if (onLocationChange) {
        onLocationChange(location);
      }
      
      if (googleMapRef.current) {
        googleMapRef.current.setCenter(location);
        googleMapRef.current.setZoom(14);
      }
    } catch (error) {
      console.error('Error getting current location:', error);
      alert('Unable to get your current location. Please check your browser permissions.');
    }
  }, [onLocationChange]);
  
  // If we don't have the Google Maps API, show a placeholder
  if (!window.google || !window.google.maps) {
    return (
      <div className={`bg-white rounded-lg shadow-md overflow-hidden ${className}`}>
        <div className="p-4 bg-primary text-white">
          <h3 className="font-heading font-bold text-lg">Pho Restaurants Near You</h3>
        </div>
        
        <div className={`map-container ${height} relative flex items-center justify-center bg-gray-100`}>
          <div className="text-center p-4">
            <MapPin className="h-10 w-10 text-primary mx-auto mb-3" />
            <p className="text-lg font-medium">Map Unavailable</p>
            <p className="text-sm text-gray-500 mb-2">Map integration requires a Google Maps API key</p>
            <div className="text-xs text-gray-400">
              Set VITE_GOOGLE_MAPS_API_KEY in your environment variables
            </div>
          </div>
        </div>
      </div>
    );
  }
  
  return (
    <div className={`bg-white rounded-lg shadow-md overflow-hidden ${className}`}>
      <div className="p-4 bg-primary text-white">
        <h3 className="font-heading font-bold text-lg">Pho Restaurants Near You</h3>
      </div>
      
      <div className={`relative ${height}`} ref={mapRef}></div>
      
      <div className="p-4">
        <h4 className="font-heading font-medium mb-3">Near This Location</h4>
        
        <div className="space-y-3">
          {(nearbyRestaurants || restaurants.slice(0, 3)).map(restaurant => (
            <Link key={restaurant.id} href={`/restaurants/${restaurant.id}`} className="flex items-center border-b border-neutral-medium pb-2">
              <div className="h-12 w-12 rounded-full overflow-hidden mr-3 flex-shrink-0">
                <img 
                  src={restaurant.imageUrl} 
                  alt={`${restaurant.name} Thumbnail`} 
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="flex-grow">
                <h5 className="font-medium">{restaurant.name}</h5>
                <p className="text-sm text-neutral-dark">
                  {getDistanceText(restaurant.distance)}
                </p>
              </div>
              <div className="flex items-center">
                <span className="text-primary font-medium mr-2">{restaurant.averageRating.toFixed(1)}</span>
                <ArrowRight className="h-4 w-4 text-neutral-dark" />
              </div>
            </Link>
          ))}
        </div>
        
        <div className="mt-4">
          <Button 
            className="w-full bg-secondary hover:bg-secondary-dark text-white"
            onClick={handleGetCurrentLocation}
          >
            <Navigation className="h-4 w-4 mr-2" /> Use My Current Location
          </Button>
        </div>
      </div>
    </div>
  );
}
