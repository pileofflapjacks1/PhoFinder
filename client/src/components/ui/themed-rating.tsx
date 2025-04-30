import React, { useState } from 'react';
import { cn } from '@/lib/utils';

// SVG icons for each rating category
const BowlIcon: React.FC<{ filled?: boolean; className?: string }> = ({ filled = false, className }) => (
  <svg 
    xmlns="http://www.w3.org/2000/svg" 
    viewBox="0 0 24 24" 
    width="24" 
    height="24" 
    fill={filled ? "currentColor" : "none"}
    stroke="currentColor" 
    strokeWidth="2" 
    strokeLinecap="round" 
    strokeLinejoin="round"
    className={className}
  >
    <path d="M3 10h18M3 14h18M5 18l1-4M10 18l.5-4M14 18l-.5-4M19 18l-1-4M5 10v4M19 10v4M21 10c0-4.418-4.03-8-9-8s-9 3.582-9 8"/>
  </svg>
);

const MeatIcon: React.FC<{ filled?: boolean; className?: string }> = ({ filled = false, className }) => (
  <svg 
    xmlns="http://www.w3.org/2000/svg" 
    viewBox="0 0 24 24" 
    width="24" 
    height="24" 
    fill={filled ? "currentColor" : "none"}
    stroke="currentColor" 
    strokeWidth="2" 
    strokeLinecap="round" 
    strokeLinejoin="round"
    className={className}
  >
    <path d="M15 11h.01M11 15h.01M16 16h.01M10 10h.01M13 13h.01M20 4a2 2 0 0 1 2 2c0 2.5-2.5 5-5 5c-3.3 0-5-1.7-5-5c0-1.3.5-3 2-4c1.5-1 3-.5 4.4.5c1 .7 1.6 1.5 1.6 1.5z"/>
    <path d="M12 15c-3.3 0-5-1.7-5-5c0-1.3.5-3 2-4c1.5-1 3-.5 4.4.5M4 20l3.5-3.5M19 14l-3 3.5M15 19l-1 1"/>
  </svg>
);

const NoodleIcon: React.FC<{ filled?: boolean; className?: string }> = ({ filled = false, className }) => (
  <svg 
    xmlns="http://www.w3.org/2000/svg" 
    viewBox="0 0 24 24" 
    width="24" 
    height="24" 
    fill={filled ? "currentColor" : "none"}
    stroke="currentColor" 
    strokeWidth="2" 
    strokeLinecap="round" 
    strokeLinejoin="round"
    className={className}
  >
    <path d="M12 6c0-2.76 2.24-5 5-5s5 2.24 5 5-2.24 5-5 5c-1.88 0-3.5-1.05-4.35-2.59"></path>
    <path d="M12 6c0-2.76-2.24-5-5-5S2 3.24 2 6s2.24 5 5 5c1.88 0 3.5-1.05 4.35-2.59"></path>
    <path d="M22 17c0 3-8 4.99-10 5.01-2 0-10-2-10-5.01M4.24 12.5l3.52 5.5M19.24 12.5l-3.52 5.5M14.24 12.5v5.5M9.76 12.5v5.5"></path>
  </svg>
);

const GreenIcon: React.FC<{ filled?: boolean; className?: string }> = ({ filled = false, className }) => (
  <svg 
    xmlns="http://www.w3.org/2000/svg" 
    viewBox="0 0 24 24" 
    width="24" 
    height="24" 
    fill={filled ? "currentColor" : "none"}
    stroke="currentColor" 
    strokeWidth="2" 
    strokeLinecap="round" 
    strokeLinejoin="round"
    className={className}
  >
    <path d="M12 2c3 4 3 9 0 14 3-4 3-10 0-14z"></path>
    <path d="M18 5c2 4 2 7 0 11 2-4 2-7 0-11z"></path>
    <path d="M6 5c2 4 2 7 0 11 2-4 2-7 0-11z"></path>
    <line x1="12" y1="16" x2="12" y2="21"></line>
  </svg>
);

// Define rating types
export type RatingType = 'broth' | 'meat' | 'noodles' | 'greens' | 'overall';

interface ThemedRatingProps {
  type: RatingType;
  value: number;
  onChange?: (value: number) => void;
  readOnly?: boolean;
  size?: 'sm' | 'md' | 'lg';
  label?: string;
  className?: string;
}

export function ThemedRating({
  type,
  value,
  onChange,
  readOnly = false,
  size = 'md',
  label,
  className,
}: ThemedRatingProps) {
  const [hoverValue, setHoverValue] = useState<number | null>(null);
  const maxRating = 5;
  
  // Select the correct icon based on type
  const IconComponent = React.useMemo(() => {
    switch (type) {
      case 'broth':
        return BowlIcon;
      case 'meat':
        return MeatIcon;
      case 'noodles':
        return NoodleIcon;
      case 'greens':
        return GreenIcon;
      case 'overall':
        return (props: { filled?: boolean; className?: string }) => (
          <svg 
            xmlns="http://www.w3.org/2000/svg" 
            viewBox="0 0 24 24" 
            width="24" 
            height="24" 
            fill={props.filled ? "currentColor" : "none"}
            stroke="currentColor" 
            strokeWidth="2" 
            strokeLinecap="round" 
            strokeLinejoin="round"
            className={props.className}
          >
            <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
          </svg>
        );
    }
  }, [type]);
  
  // Determine size class
  const sizeClass = React.useMemo(() => {
    switch (size) {
      case 'sm':
        return 'h-4 w-4';
      case 'lg':
        return 'h-8 w-8';
      default:
        return 'h-6 w-6';
    }
  }, [size]);
  
  // Get color class based on type
  const colorClass = React.useMemo(() => {
    switch (type) {
      case 'broth':
        return 'text-amber-600 dark:text-amber-500'; 
      case 'meat':
        return 'text-red-600 dark:text-red-500';
      case 'noodles':
        return 'text-yellow-600 dark:text-yellow-500';
      case 'greens':
        return 'text-green-600 dark:text-green-500';
      case 'overall':
        return 'text-primary dark:text-primary-light';
    }
  }, [type]);
  
  const displayValue = hoverValue !== null ? hoverValue : value;
  
  return (
    <div className={cn("flex flex-col gap-1", className)}>
      {label && <div className="text-sm font-medium">{label}</div>}
      
      <div className="flex items-center">
        {Array.from({ length: maxRating }).map((_, index) => {
          const ratingValue = index + 1;
          
          return (
            <div 
              key={index}
              className={cn(
                "cursor-pointer p-0.5 transition-transform", 
                readOnly ? "cursor-default" : "",
                displayValue >= ratingValue && "scale-110"
              )}
              onClick={() => {
                if (!readOnly && onChange) {
                  // If clicking the same value, clear it
                  onChange(value === ratingValue ? 0 : ratingValue);
                }
              }}
              onMouseEnter={() => !readOnly && setHoverValue(ratingValue)}
              onMouseLeave={() => !readOnly && setHoverValue(null)}
            >
              <IconComponent 
                filled={displayValue >= ratingValue}
                className={cn(
                  sizeClass,
                  displayValue >= ratingValue ? colorClass : "text-gray-300 dark:text-gray-600"
                )}
              />
            </div>
          );
        })}
        
        {!readOnly && (
          <div className="ml-2 text-sm font-medium text-gray-500">
            {displayValue > 0 ? displayValue : "Not rated"}
          </div>
        )}
      </div>
    </div>
  );
}