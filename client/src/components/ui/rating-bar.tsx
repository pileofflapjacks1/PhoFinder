import React from 'react';
import { cn } from '@/lib/utils';

interface RatingBarProps {
  value: number;
  label?: string;
  maxValue?: number;
  className?: string;
  barClassName?: string;
}

export function RatingBar({
  value,
  label,
  maxValue = 5,
  className,
  barClassName
}: RatingBarProps) {
  // Calculate percentage (with safety checks)
  const safeValue = Math.max(0, Math.min(value, maxValue));
  const percentage = (safeValue / maxValue) * 100;
  
  return (
    <div className={cn('w-full', className)}>
      {label && (
        <p className="text-sm text-neutral-dark">{label}</p>
      )}
      <div className="w-full bg-neutral-medium rounded-full overflow-hidden">
        <div 
          className={cn('rating-bar bg-primary', barClassName)} 
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
}
