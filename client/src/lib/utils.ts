import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatRating(rating: number): string {
  return rating.toFixed(1);
}

export function formatPrice(price: number): string {
  return '$'.repeat(price);
}

export function getDistanceText(distance: number | undefined): string {
  if (distance === undefined) return "Distance unknown";
  if (distance < 0.1) return "Less than 0.1 miles away";
  return `${distance.toFixed(1)} miles away`;
}
