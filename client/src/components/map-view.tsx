import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { MapPin, Navigation, ArrowRight, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { StarRating } from '@/components/ui/star-rating';
import { Link, useLocation } from 'wouter';
import { getDistanceText } from '@/lib/utils';
import { getCurrentLocation } from '@/lib/location';
import { loadMapKit } from '@/lib/mapkit';
import { type RestaurantWithRatings } from '@shared/schema';
import { apiRequest } from '@/lib/queryClient';

interface MapViewProps {
  restaurants: RestaurantWithRatings[];
  userLocation?: { lat: number; lng: number };
  onLocationChange?: (location: { lat: number; lng: number }) => void;
  height?: string;
  className?: string;
  // Just the map, without the header, nearby list and location button
  compact?: boolean;
}

type MapStatus = 'loading' | 'ready' | 'unavailable';

export default function MapView({
  restaurants,
  userLocation,
  onLocationChange,
  height = 'h-96',
  className = '',
  compact = false,
}: MapViewProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapkitMapRef = useRef<mapkit.Map | null>(null);
  const [status, setStatus] = useState<MapStatus>('loading');
  const [locationError, setLocationError] = useState<string | null>(null);
  const [, setLocation] = useLocation();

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
      const res = await apiRequest('GET', `/api/restaurants/nearby?${params}`);
      return res.json();
    },
    enabled: !compact && !!userLocation?.lat && !!userLocation?.lng,
  });

  // Create the Apple map once MapKit has loaded. The map container is always
  // rendered, so it exists by the time MapKit is ready.
  useEffect(() => {
    let cancelled = false;
    loadMapKit()
      .then((mk) => {
        if (cancelled || !mapRef.current) return;
        mapkitMapRef.current = new mk.Map(mapRef.current, {
          showsMapTypeControl: false,
          showsUserLocationControl: false,
          isRotationEnabled: false,
        });
        setStatus('ready');
      })
      .catch((error) => {
        if (cancelled) return;
        if (error.message !== 'not-configured') console.error('Map failed to load:', error);
        setStatus('unavailable');
      });

    return () => {
      cancelled = true;
      mapkitMapRef.current?.destroy();
      mapkitMapRef.current = null;
    };
  }, []);

  // Show restaurant pins (and the user's location) whenever they change.
  useEffect(() => {
    const map = mapkitMapRef.current;
    if (status !== 'ready' || !map) return;

    map.removeAnnotations(map.annotations);

    // With several pins, each pin's bubble gets a "View" button that opens
    // the restaurant. (On a restaurant's own page there's nothing to open.)
    const viewButton = (restaurant: RestaurantWithRatings): mapkit.AnnotationCalloutDelegate => ({
      calloutRightAccessoryForAnnotation: () => {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = 'View';
        button.style.cssText = 'color:#D42E12;font-weight:600;padding:0 8px';
        button.onclick = () => setLocation(`/restaurants/${restaurant.id}`);
        return button;
      },
    });

    const pins = restaurants.map(
      (restaurant) =>
        new mapkit.MarkerAnnotation(new mapkit.Coordinate(restaurant.latitude, restaurant.longitude), {
          title: restaurant.name,
          subtitle: restaurant.address,
          color: '#D42E12',
          glyphText: '🍜',
          callout: restaurants.length > 1 ? viewButton(restaurant) : undefined,
        }),
    );

    const items: mapkit.Annotation[] = [...pins];
    if (userLocation) {
      items.push(
        new mapkit.MarkerAnnotation(new mapkit.Coordinate(userLocation.lat, userLocation.lng), {
          title: 'You are here',
          color: '#276749',
          glyphText: '•',
        }),
      );
    }

    if (items.length === 0) return;
    map.showItems(items, {
      animate: false,
      padding: new mapkit.Padding(40, 40, 40, 40),
      // Don't zoom in to street level when there's a single pin.
      minimumSpan: new mapkit.CoordinateSpan(0.01, 0.01),
    });
  }, [restaurants, userLocation, status, setLocation]);

  const handleGetCurrentLocation = useCallback(async () => {
    setLocationError(null);
    try {
      const location = await getCurrentLocation();
      onLocationChange?.(location);
    } catch (error) {
      setLocationError((error as Error).message);
    }
  }, [onLocationChange]);

  const mapArea = (
    <div className={`relative ${height}`}>
      <div ref={mapRef} className="absolute inset-0" data-testid="apple-map" />
      {status !== 'ready' && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-100">
          {status === 'loading' ? (
            <Loader2 className="h-8 w-8 animate-spin text-primary" aria-label="Loading map" />
          ) : (
            <div className="p-4 text-center">
              <MapPin className="mx-auto mb-3 h-10 w-10 text-primary" />
              <p className="text-lg font-medium">Map unavailable</p>
              {!compact && (
                <p className="text-sm text-gray-500">You can still browse restaurants and find ones near you.</p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );

  if (compact) {
    return <div className={`overflow-hidden rounded-lg ${className}`}>{mapArea}</div>;
  }

  return (
    <div className={`bg-white rounded-lg shadow-md overflow-hidden ${className}`}>
      <div className="p-4 bg-primary text-white">
        <h3 className="font-heading font-bold text-lg">Pho Restaurants Near You</h3>
      </div>
      
      {mapArea}
      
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
          {locationError && <p className="mt-2 text-sm text-red-600">{locationError}</p>}
        </div>
      </div>
    </div>
  );
}
