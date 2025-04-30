import React, { useState } from 'react';
import { useRoute, useLocation } from 'wouter';
import { useQuery, useMutation } from '@tanstack/react-query';
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { ChevronLeft, Star } from 'lucide-react';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StarRating } from '@/components/ui/star-rating';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import { queryClient } from '@/lib/queryClient';
import { CriteriaIds } from '@shared/schema';

// Form schema with Zod validation
const reviewSchema = z.object({
  userId: z.number().default(1), // In a real app, this would come from authentication
  overallRating: z.number().min(1).max(5),
  comment: z.string().optional(),
  visitDate: z.string().refine(date => !isNaN(Date.parse(date)), {
    message: "Please enter a valid date",
  }),
  criteriaRatings: z.array(
    z.object({
      criteriaId: z.number(),
      rating: z.number().min(1).max(5),
    })
  ),
});

export default function AddReview() {
  const [, params] = useRoute('/restaurants/:id/review');
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const restaurantId = params?.id ? parseInt(params.id) : null;
  
  // Criteria state for UI
  const [brothRating, setBrothRating] = useState(3);
  const [meatRating, setMeatRating] = useState(3);
  const [noodleRating, setNoodleRating] = useState(3);
  const [greensRating, setGreensRating] = useState(3);
  const [overallRating, setOverallRating] = useState(3);
  
  // Fetch restaurant details
  const { data: restaurant, isLoading } = useQuery({
    queryKey: [`/api/restaurants/${restaurantId}`],
    enabled: !!restaurantId,
  });
  
  // Define form with react-hook-form and zod validation
  const form = useForm<z.infer<typeof reviewSchema>>({
    resolver: zodResolver(reviewSchema),
    defaultValues: {
      userId: 1, // Default user ID
      overallRating: 3,
      comment: "",
      visitDate: new Date().toISOString().slice(0, 10), // Today's date
      criteriaRatings: [
        { criteriaId: CriteriaIds.BROTH, rating: 3 },
        { criteriaId: CriteriaIds.MEAT, rating: 3 },
        { criteriaId: CriteriaIds.NOODLES, rating: 3 },
        { criteriaId: CriteriaIds.GREENS, rating: 3 },
      ],
    },
  });
  
  // Create mutation for submitting the review
  const submitReviewMutation = useMutation({
    mutationFn: (data: z.infer<typeof reviewSchema>) => 
      apiRequest('POST', `/api/restaurants/${restaurantId}/reviews`, data),
    onSuccess: () => {
      // Show success message
      toast({
        title: "Review Submitted",
        description: "Thank you for your review!",
      });
      
      // Invalidate queries to refresh data
      queryClient.invalidateQueries({ queryKey: [`/api/restaurants/${restaurantId}`] });
      queryClient.invalidateQueries({ queryKey: [`/api/restaurants/${restaurantId}/reviews`] });
      
      // Redirect to restaurant details page
      setLocation(`/restaurants/${restaurantId}`);
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "There was a problem submitting your review. Please try again.",
        variant: "destructive",
      });
      console.error("Error submitting review:", error);
    },
  });
  
  // Handle form submission
  const onSubmit = (data: z.infer<typeof reviewSchema>) => {
    // Update the overall rating and criteria ratings from the state
    data.overallRating = overallRating;
    data.criteriaRatings = [
      { criteriaId: CriteriaIds.BROTH, rating: brothRating },
      { criteriaId: CriteriaIds.MEAT, rating: meatRating },
      { criteriaId: CriteriaIds.NOODLES, rating: noodleRating },
      { criteriaId: CriteriaIds.GREENS, rating: greensRating },
    ];
    
    // Submit the form
    submitReviewMutation.mutate(data);
  };
  
  if (!restaurantId) {
    return (
      <div className="container mx-auto px-4 py-12">
        <Card>
          <CardContent className="pt-6">
            <h2 className="text-2xl font-bold">Restaurant Not Found</h2>
            <p className="mt-2">The restaurant you're looking for does not exist.</p>
            <Button 
              variant="outline" 
              className="mt-4"
              onClick={() => setLocation('/')}
            >
              <ChevronLeft className="h-4 w-4 mr-1" /> Back to Home
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }
  
  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-12">
        <Card>
          <CardContent className="pt-6">
            <h2 className="text-2xl font-bold">Loading Restaurant Details...</h2>
          </CardContent>
        </Card>
      </div>
    );
  }
  
  if (!restaurant) {
    return (
      <div className="container mx-auto px-4 py-12">
        <Card>
          <CardContent className="pt-6">
            <h2 className="text-2xl font-bold">Restaurant Not Found</h2>
            <p className="mt-2">The restaurant you're looking for does not exist.</p>
            <Button 
              variant="outline" 
              className="mt-4"
              onClick={() => setLocation('/')}
            >
              <ChevronLeft className="h-4 w-4 mr-1" /> Back to Home
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }
  
  return (
    <div className="container mx-auto px-4 py-12">
      <Button 
        variant="outline" 
        className="mb-6"
        onClick={() => setLocation(`/restaurants/${restaurantId}`)}
      >
        <ChevronLeft className="h-4 w-4 mr-1" /> Back to {restaurant.name}
      </Button>
      
      <div className="max-w-2xl mx-auto">
        <Card>
          <CardHeader>
            <CardTitle className="text-center text-2xl">
              <Star className="inline-block text-primary mr-2" />
              Rate Your Experience at {restaurant.name}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                {/* Overall Rating */}
                <div className="mb-8">
                  <h3 className="text-lg font-medium mb-4 text-center">Overall Rating</h3>
                  <div className="flex justify-center">
                    <StarRating 
                      rating={overallRating} 
                      size="lg" 
                      interactive={true}
                      onChange={setOverallRating}
                    />
                  </div>
                </div>
                
                {/* Criteria Ratings */}
                <div className="space-y-6 mb-8">
                  <h3 className="text-lg font-medium">Detailed Ratings</h3>
                  
                  <div className="space-y-4">
                    <div>
                      <div className="flex justify-between items-center mb-2">
                        <label className="font-medium">Broth Flavor & Quality</label>
                        <StarRating 
                          rating={brothRating} 
                          size="sm" 
                          showValue={false} 
                          interactive={true}
                          onChange={setBrothRating}
                        />
                      </div>
                      <input 
                        type="range" 
                        min="1" 
                        max="5" 
                        step="0.5"
                        value={brothRating} 
                        className="rating-input w-full" 
                        onChange={(e) => setBrothRating(parseFloat(e.target.value))}
                      />
                      <div className="flex justify-between text-xs text-neutral-dark">
                        <span>Poor</span>
                        <span>Average</span>
                        <span>Excellent</span>
                      </div>
                    </div>
                    
                    <div>
                      <div className="flex justify-between items-center mb-2">
                        <label className="font-medium">Meat Quantity & Quality</label>
                        <StarRating 
                          rating={meatRating} 
                          size="sm" 
                          showValue={false} 
                          interactive={true}
                          onChange={setMeatRating}
                        />
                      </div>
                      <input 
                        type="range" 
                        min="1" 
                        max="5" 
                        step="0.5"
                        value={meatRating} 
                        className="rating-input w-full" 
                        onChange={(e) => setMeatRating(parseFloat(e.target.value))}
                      />
                      <div className="flex justify-between text-xs text-neutral-dark">
                        <span>Poor</span>
                        <span>Average</span>
                        <span>Excellent</span>
                      </div>
                    </div>
                    
                    <div>
                      <div className="flex justify-between items-center mb-2">
                        <label className="font-medium">Noodle Quantity & Quality</label>
                        <StarRating 
                          rating={noodleRating} 
                          size="sm" 
                          showValue={false} 
                          interactive={true}
                          onChange={setNoodleRating}
                        />
                      </div>
                      <input 
                        type="range" 
                        min="1" 
                        max="5" 
                        step="0.5"
                        value={noodleRating} 
                        className="rating-input w-full" 
                        onChange={(e) => setNoodleRating(parseFloat(e.target.value))}
                      />
                      <div className="flex justify-between text-xs text-neutral-dark">
                        <span>Poor</span>
                        <span>Average</span>
                        <span>Excellent</span>
                      </div>
                    </div>
                    
                    <div>
                      <div className="flex justify-between items-center mb-2">
                        <label className="font-medium">Herbs & Greens</label>
                        <StarRating 
                          rating={greensRating} 
                          size="sm" 
                          showValue={false} 
                          interactive={true}
                          onChange={setGreensRating}
                        />
                      </div>
                      <input 
                        type="range" 
                        min="1" 
                        max="5" 
                        step="0.5"
                        value={greensRating} 
                        className="rating-input w-full" 
                        onChange={(e) => setGreensRating(parseFloat(e.target.value))}
                      />
                      <div className="flex justify-between text-xs text-neutral-dark">
                        <span>Poor</span>
                        <span>Average</span>
                        <span>Excellent</span>
                      </div>
                    </div>
                  </div>
                </div>
                
                {/* Visit Date */}
                <FormField
                  control={form.control}
                  name="visitDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>When did you visit?</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                {/* Comment */}
                <FormField
                  control={form.control}
                  name="comment"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Review Comments (Optional)</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="Share your experience with this restaurant..." 
                          className="min-h-[120px]" 
                          {...field} 
                        />
                      </FormControl>
                      <FormDescription>
                        Tell others what you liked or didn't like about your pho experience.
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <div className="pt-4">
                  <Button 
                    type="submit" 
                    className="w-full bg-primary hover:bg-primary-dark"
                    disabled={submitReviewMutation.isPending}
                  >
                    {submitReviewMutation.isPending ? "Submitting..." : "Submit Review"}
                  </Button>
                </div>
              </form>
            </Form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
