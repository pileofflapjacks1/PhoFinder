import React from 'react';
import { cn } from '@/lib/utils';

interface StarRatingProps {
  rating: number;
  size?: 'sm' | 'md' | 'lg';
  showValue?: boolean;
  className?: string;
  valueClassName?: string;
  showCount?: boolean;
  count?: number;
  interactive?: boolean;
  onChange?: (value: number) => void;
}

export function StarRating({
  rating,
  size = 'md',
  showValue = true,
  className,
  valueClassName,
  showCount = false,
  count,
  interactive = false,
  onChange
}: StarRatingProps) {
  
  const [hoverRating, setHoverRating] = React.useState(0);
  
  const renderStars = () => {
    const elements = [];
    const displayRating = interactive && hoverRating > 0 ? hoverRating : rating;
    
    for (let i = 1; i <= 5; i++) {
      const starClass = i <= Math.floor(displayRating) 
        ? 'fas fa-star active'
        : i - 0.5 <= displayRating 
          ? 'fas fa-star-half-alt active' 
          : 'fas fa-star';
      
      elements.push(
        <i 
          key={i}
          className={starClass}
          onClick={() => interactive && onChange?.(i)}
          onMouseEnter={() => interactive && setHoverRating(i)}
          onMouseLeave={() => interactive && setHoverRating(0)}
          style={interactive ? { cursor: 'pointer' } : undefined}
        />
      );
    }
    return elements;
  };
  
  const sizeClasses = {
    sm: 'text-xs',
    md: 'text-sm',
    lg: 'text-lg',
  };
  
  return (
    <div className={cn('flex items-center', className)}>
      <div className={cn('rating-stars mr-2', sizeClasses[size])}>
        {renderStars()}
      </div>
      
      {showValue && (
        <span className={cn('text-neutral-dark font-medium', valueClassName)}>
          {rating.toFixed(1)}
        </span>
      )}
      
      {showCount && count !== undefined && (
        <span className="text-neutral-dark ml-2">({count} reviews)</span>
      )}
    </div>
  );
}
