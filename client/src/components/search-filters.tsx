import React from 'react';
import { useLocation } from 'wouter';
import { ChevronsUpDown } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface SearchFiltersProps {
  totalResults: number;
  sortBy: string;
  onSortChange: (value: string) => void;
  criteriaFilter: string;
  onCriteriaChange: (value: string) => void;
  priceFilter: string;
  onPriceChange: (value: string) => void;
}

export default function SearchFilters({
  totalResults,
  sortBy,
  onSortChange,
  criteriaFilter,
  onCriteriaChange,
  priceFilter,
  onPriceChange,
}: SearchFiltersProps) {
  return (
    <section className="container mx-auto px-4 py-6">
      <div className="bg-white rounded-lg shadow-md p-4 flex flex-col md:flex-row md:items-center justify-between">
        <div className="mb-4 md:mb-0">
          <h3 className="font-heading font-medium text-lg">Filter Results</h3>
          <p className="text-sm text-neutral-dark">{totalResults} restaurants found</p>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 w-full md:w-auto">
          <Select value={sortBy} onValueChange={onSortChange}>
            <SelectTrigger className="w-full bg-neutral-light">
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="rating">Sort by: Rating</SelectItem>
              <SelectItem value="name">Sort by: Name</SelectItem>
              <SelectItem value="distance">Sort by: Distance</SelectItem>
            </SelectContent>
          </Select>
          
          <Select value={criteriaFilter} onValueChange={onCriteriaChange}>
            <SelectTrigger className="w-full bg-neutral-light">
              <SelectValue placeholder="Filter by criteria" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Criteria</SelectItem>
              <SelectItem value="broth">Best Broth</SelectItem>
              <SelectItem value="meat">Best Meat</SelectItem>
              <SelectItem value="noodles">Best Noodles</SelectItem>
              <SelectItem value="greens">Best Greens</SelectItem>
            </SelectContent>
          </Select>
          
          <Select value={priceFilter} onValueChange={onPriceChange}>
            <SelectTrigger className="w-full bg-neutral-light">
              <SelectValue placeholder="Price range" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Price: Any</SelectItem>
              <SelectItem value="1">Price: $</SelectItem>
              <SelectItem value="2">Price: $$</SelectItem>
              <SelectItem value="3">Price: $$$</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
    </section>
  );
}
