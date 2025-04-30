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
    <path d="M19.25 10H4.75C3.233 10 2 11.233 2 12.75v.5a6.75 6.75 0 0 0 6.75 6.75h6.5A6.75 6.75 0 0 0 22 13.25v-.5C22 11.233 20.767 10 19.25 10Z" />
    <path d="M12 15a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z" fill={filled ? "currentColor" : "none"} />
    <path d="M6 10V7a6 6 0 0 1 12 0v3" />
    <path d="M15 19a2 2 0 0 1-2 2h-2a2 2 0 0 1-2-2" />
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
    <path d="M14.5 4.5a3.5 3.5 0 0 0-5 0m0 0a3.5 3.5 0 0 0 0 5H12m-2.5-5a3.5 3.5 0 0 1 0 5H12m0 0h5.5m-5.5 0L5.5 19.5m0 0a2 2 0 0 0 2 2m-2-2a2 2 0 0 1-2-2v-1.5m4 5.5a2 2 0 0 1-2-2m2 2h5m-5 0a2 2 0 0 0 2 2h1m10-5.5-6.5-6.5m0 0H12" />
    <path d="M17.5 12.5a1 1 0 0 0 1 1m-1-1a1 1 0 0 1 1-1m-1 1h-1m2 0h1m-2-2a1 1 0 0 0 1-1m-1 1a1 1 0 0 1 1 1m-1-1v-1m0 2v1m2-2a1 1 0 0 0-1-1m1 1a1 1 0 0 1-1 1m1-1h1m-2 0h-1" />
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
    <path d="M10 6V2m4 4V2M3 12h18m-3 4c-.5-1-1.5-2-3.5-2s-3 1-3.5 2m7 0c.5 1 1.5 2 3.5 2m-10.5-2c-.5 1-1.5 2-3.5 2M6 9v1m4-1v1m4-1v1m4-1v1m-9 11v-6m5 6v-6m5-4v4c0 1-1 2-2 2s-2-1-2-2v-4m-5 0v4c0 1-1 2-2 2s-2-1-2-2v-4" />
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