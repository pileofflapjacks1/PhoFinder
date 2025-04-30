import React from 'react';
import { Link } from 'wouter';
import { MapPin, ArrowRight } from 'lucide-react';
import { StarRating } from '@/components/ui/star-rating';
import { ThemedRating } from '@/components/ui/themed-rating';
import { formatPrice } from '@/lib/utils';
import { CriteriaIds, type RestaurantWithRatings } from '@shared/schema';

interface RestaurantCardProps {
  restaurant: RestaurantWithRatings;
}

export default function RestaurantCard({ restaurant }: RestaurantCardProps) {
  const {
    id,
    name,
    address,
    city,
    state,
    priceLevel,
    averageRating,
    reviewCount,
    criteriaRatings,
    tags
  } = restaurant;
  
  return (
    <div className="bg-white rounded-lg shadow-md overflow-hidden mb-6 hover:shadow-lg transition-shadow">
      <div className="p-4">
        <div className="flex justify-between items-start">
          <h3 className="font-heading font-bold text-xl mb-1">{name}</h3>
          {tags && tags.length > 0 && (
            <span className={`${tags[0] === 'Top Rated' ? 'bg-primary-light' : tags[0] === 'Best Broth' ? 'bg-accent' : 'bg-secondary'} text-white px-2 py-1 rounded-full text-xs font-medium`}>
              {tags[0]}
            </span>
          )}
        </div>
        
        <StarRating 
          rating={averageRating} 
          showCount={true}
          count={reviewCount}
          className="mb-2"
        />
        
        <p className="text-neutral-dark mb-3">
          <MapPin className="h-4 w-4 text-primary inline mr-1" /> 
          {address}, {city}, {state}
        </p>
        
        <div className="grid grid-cols-2 gap-2 mb-4">
          <ThemedRating 
            type="broth"
            label="Broth"
            value={criteriaRatings[CriteriaIds.BROTH] || 0}
            readOnly={true}
            size="sm"
          />
          <ThemedRating 
            type="meat"
            label="Meat"
            value={criteriaRatings[CriteriaIds.MEAT] || 0}
            readOnly={true}
            size="sm"
          />
          <ThemedRating 
            type="noodles"
            label="Noodles"
            value={criteriaRatings[CriteriaIds.NOODLES] || 0}
            readOnly={true}
            size="sm"
          />
          <ThemedRating 
            type="greens"
            label="Greens"
            value={criteriaRatings[CriteriaIds.GREENS] || 0}
            readOnly={true}
            size="sm"
          />
        </div>
        
        <div className="flex items-center justify-between">
          <span className="text-neutral-dark font-medium">
            {formatPrice(priceLevel)}
          </span>
          <Link href={`/restaurants/${id}`} className="text-primary hover:text-primary-dark font-medium flex items-center">
            View Details <ArrowRight className="h-4 w-4 ml-1" />
          </Link>
        </div>
      </div>
    </div>
  );
}