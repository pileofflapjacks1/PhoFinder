import { useMemo, useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { Restaurant, restaurantInputSchema, type RestaurantInput } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";
import { Redirect } from "wouter";
import { Loader2, Plus, Edit, Trash2 } from "lucide-react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { apiRequest, queryClient } from "@/lib/queryClient";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter
} from "@/components/ui/dialog";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { formatPrice } from "@/lib/utils";
import ReportsQueue from "@/components/reports-queue";
import { ImagePreview, LocationLookup, TagPicker } from "@/components/restaurant-form-fields";

import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";

// Same rules the server applies (see shared/schema.ts)
const restaurantFormSchema = restaurantInputSchema;
type RestaurantFormValues = RestaurantInput;

// Tags the app gives their own colours, offered alongside ones already in use
const STANDARD_TAGS = ["Top Rated", "Best Broth", "Best Value", "Local Favorite"];

const emptyRestaurant: RestaurantFormValues = {
  name: "",
  address: "",
  city: "",
  state: "",
  zipCode: "",
  description: "",
  priceLevel: 1,
  imageUrl: "",
  phoneNumber: "",
  website: "",
  latitude: 0,
  longitude: 0,
  tags: [],
};

export default function AdminDashboard() {
  const { user, isLoading: isAuthLoading } = useAuth();
  const [isAdmin, setIsAdmin] = useState<boolean>(false);
  const [isAdminLoading, setIsAdminLoading] = useState<boolean>(true);
  const [isRestaurantDialogOpen, setIsRestaurantDialogOpen] = useState<boolean>(false);
  const [currentRestaurant, setCurrentRestaurant] = useState<Restaurant | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState<boolean>(false);
  const [restaurantToDelete, setRestaurantToDelete] = useState<Restaurant | null>(null);
  
  const { toast } = useToast();

  // Check if user is admin
  useQuery({
    queryKey: ["/api/admin/check"],
    queryFn: async () => {
      try {
        const res = await apiRequest("GET", "/api/admin/check");
        const data = await res.json();
        setIsAdmin(data.isAdmin);
        return data;
      } catch (error) {
        setIsAdmin(false);
        return { isAdmin: false };
      } finally {
        setIsAdminLoading(false);
      }
    },
    enabled: !!user
  });

  // Get all restaurants
  const { data: restaurants, isLoading: isRestaurantsLoading } = useQuery({
    queryKey: ["/api/restaurants"],
    queryFn: async () => {
      const res = await apiRequest("GET", "/api/restaurants");
      return res.json();
    },
    enabled: !!user && isAdmin
  });

  // Restaurant form
  const form = useForm<RestaurantFormValues>({
    resolver: zodResolver(restaurantFormSchema),
    defaultValues: emptyRestaurant,
  });

  const [watchedName, watchedAddress, watchedCity, watchedState, watchedZip, watchedLatitude, watchedLongitude] =
    form.watch(["name", "address", "city", "state", "zipCode", "latitude", "longitude"]);

  const tagSuggestions = useMemo(() => {
    const inUse = (restaurants as Restaurant[] | undefined)?.flatMap((r) => r.tags ?? []) ?? [];
    return Array.from(new Set([...STANDARD_TAGS, ...inUse]));
  }, [restaurants]);

  // Create restaurant mutation
  const createRestaurantMutation = useMutation({
    mutationFn: async (data: RestaurantFormValues) => {
      const res = await apiRequest("POST", "/api/restaurants", data);
      return res.json();
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Restaurant created successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/restaurants"] });
      setIsRestaurantDialogOpen(false);
      form.reset();
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  // Update restaurant mutation
  const updateRestaurantMutation = useMutation({
    mutationFn: async (data: RestaurantFormValues & { id: number }) => {
      const { id, ...rest } = data;
      const res = await apiRequest("PUT", `/api/restaurants/${id}`, rest);
      return res.json();
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Restaurant updated successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/restaurants"] });
      setIsRestaurantDialogOpen(false);
      setCurrentRestaurant(null);
      form.reset();
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  // Delete restaurant mutation
  const deleteRestaurantMutation = useMutation({
    mutationFn: async (id: number) => {
      const res = await apiRequest("DELETE", `/api/restaurants/${id}`);
      return res.json();
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Restaurant deleted successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/restaurants"] });
      setIsDeleteDialogOpen(false);
      setRestaurantToDelete(null);
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  const onSubmit = (data: RestaurantFormValues) => {
    if (currentRestaurant) {
      updateRestaurantMutation.mutate({ ...data, id: currentRestaurant.id });
    } else {
      createRestaurantMutation.mutate(data);
    }
  };

  const handleEditRestaurant = (restaurant: Restaurant) => {
    setCurrentRestaurant(restaurant);
    form.reset({
      name: restaurant.name,
      address: restaurant.address,
      city: restaurant.city,
      state: restaurant.state,
      zipCode: restaurant.zipCode,
      description: restaurant.description,
      priceLevel: restaurant.priceLevel,
      imageUrl: restaurant.imageUrl,
      phoneNumber: restaurant.phoneNumber || "",
      website: restaurant.website || "",
      latitude: restaurant.latitude,
      longitude: restaurant.longitude,
      tags: restaurant.tags || []
    });
    setIsRestaurantDialogOpen(true);
  };

  const handleAddRestaurant = () => {
    setCurrentRestaurant(null);
    form.reset(emptyRestaurant);
    setIsRestaurantDialogOpen(true);
  };

  const handleDeleteRestaurant = (restaurant: Restaurant) => {
    setRestaurantToDelete(restaurant);
    setIsDeleteDialogOpen(true);
  };

  const confirmDelete = () => {
    if (restaurantToDelete) {
      deleteRestaurantMutation.mutate(restaurantToDelete.id);
    }
  };

  // Loading state
  if (isAuthLoading || isAdminLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-border" />
      </div>
    );
  }

  // Redirect if not logged in or not admin
  if (!user) {
    return <Redirect to="/auth" />;
  }

  if (!isAdmin) {
    return (
      <div className="container py-10">
        <Card>
          <CardHeader>
            <CardTitle>Access Denied</CardTitle>
            <CardDescription>
              You do not have permission to access the admin dashboard.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p>Please contact the administrator if you believe this is a mistake.</p>
            <Button className="mt-4" onClick={() => window.history.back()}>
              Go Back
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container py-10">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold">Admin Dashboard</h1>
          <p className="text-muted-foreground">Manage restaurants and reviews</p>
        </div>
        <Button onClick={handleAddRestaurant}>
          <Plus className="mr-2 h-4 w-4" /> Add Restaurant
        </Button>
      </div>

      <ReportsQueue />

      {/* Restaurant Management */}
      <Card className="mb-8">
        <CardHeader>
          <CardTitle>Restaurant Management</CardTitle>
          <CardDescription>Add, edit, or remove restaurants from the platform</CardDescription>
        </CardHeader>
        <CardContent>
          {isRestaurantsLoading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-border" />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Location</TableHead>
                  <TableHead>Price</TableHead>
                  <TableHead>Rating</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {restaurants?.map((restaurant: any) => (
                  <TableRow key={restaurant.id}>
                    <TableCell className="font-medium">{restaurant.name}</TableCell>
                    <TableCell>{restaurant.city}, {restaurant.state}</TableCell>
                    <TableCell>{formatPrice(restaurant.priceLevel)}</TableCell>
                    <TableCell>{restaurant.averageRating.toFixed(1)} ({restaurant.reviewCount})</TableCell>
                    <TableCell>
                      <div className="flex space-x-2">
                        <Button 
                          variant="outline" 
                          size="sm" 
                          onClick={() => handleEditRestaurant(restaurant)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button 
                          variant="outline" 
                          size="sm" 
                          className="text-destructive" 
                          onClick={() => handleDeleteRestaurant(restaurant)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Restaurant Form Dialog */}
      <Dialog open={isRestaurantDialogOpen} onOpenChange={setIsRestaurantDialogOpen}>
        <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{currentRestaurant ? 'Edit Restaurant' : 'Add New Restaurant'}</DialogTitle>
            <DialogDescription>
              {currentRestaurant 
                ? 'Update the restaurant details below.' 
                : 'Fill in the restaurant details to add it to the platform.'}
            </DialogDescription>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem className="col-span-2">
                      <FormLabel>Restaurant Name</FormLabel>
                      <FormControl>
                        <Input placeholder="Enter restaurant name" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="address"
                  render={({ field }) => (
                    <FormItem className="col-span-2">
                      <FormLabel>Address</FormLabel>
                      <FormControl>
                        <Input placeholder="Street address" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="city"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>City</FormLabel>
                      <FormControl>
                        <Input placeholder="City" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="state"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>State</FormLabel>
                      <FormControl>
                        <Input placeholder="State" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="zipCode"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Zip Code</FormLabel>
                      <FormControl>
                        <Input placeholder="Zip code" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="priceLevel"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Price Level (1-3)</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          min="1" 
                          max="3" 
                          placeholder="Price level" 
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="phoneNumber"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Phone Number</FormLabel>
                      <FormControl>
                        <Input placeholder="Phone number" {...field} value={field.value || ''} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="website"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Website</FormLabel>
                      <FormControl>
                        <Input placeholder="Website URL" {...field} value={field.value || ''} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="col-span-2 space-y-3 rounded-md border p-3">
                  <div>
                    <p className="text-sm font-medium">Location</p>
                    <p className="text-sm text-muted-foreground">
                      Where the pin goes on the map, and how distances are worked out.
                    </p>
                  </div>
                  <LocationLookup
                    address={[watchedAddress, watchedCity, watchedState, watchedZip].filter((part) => part?.trim()).join(", ")}
                    name={watchedName}
                    latitude={Number(watchedLatitude)}
                    longitude={Number(watchedLongitude)}
                    onFound={(lat, lng) => {
                      form.setValue("latitude", lat, { shouldValidate: true, shouldDirty: true });
                      form.setValue("longitude", lng, { shouldValidate: true, shouldDirty: true });
                    }}
                  />
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="latitude"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Latitude</FormLabel>
                          <FormControl>
                            <Input type="number" step="any" placeholder="Latitude" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="longitude"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Longitude</FormLabel>
                          <FormControl>
                            <Input type="number" step="any" placeholder="Longitude" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </div>

                <FormField
                  control={form.control}
                  name="imageUrl"
                  render={({ field }) => (
                    <FormItem className="col-span-2">
                      <FormLabel>Image URL</FormLabel>
                      <FormControl>
                        <Input placeholder="https://… (optional)" {...field} />
                      </FormControl>
                      <FormDescription>
                        Use a photo you have the right to use. Leave empty for the default image.
                      </FormDescription>
                      <ImagePreview url={field.value ?? ""} />
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem className="col-span-2">
                      <FormLabel>Description</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="Restaurant description" 
                          className="min-h-[100px]" 
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="tags"
                  render={({ field }) => (
                    <FormItem className="col-span-2">
                      <FormLabel>Tags</FormLabel>
                      <FormControl>
                        <TagPicker value={field.value ?? []} onChange={field.onChange} suggestions={tagSuggestions} />
                      </FormControl>
                      <FormDescription>Up to 5 labels shown on the restaurant, like Best Broth.</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <DialogFooter>
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setIsRestaurantDialogOpen(false)}
                >
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  disabled={
                    createRestaurantMutation.isPending || 
                    updateRestaurantMutation.isPending
                  }
                >
                  {(createRestaurantMutation.isPending || updateRestaurantMutation.isPending) && (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  )}
                  {currentRestaurant ? 'Update Restaurant' : 'Add Restaurant'}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete the restaurant 
              <Badge variant="outline" className="mx-1">
                {restaurantToDelete?.name}
              </Badge>
              and all associated reviews. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={confirmDelete}
              disabled={deleteRestaurantMutation.isPending}
              className="bg-destructive text-destructive-foreground"
            >
              {deleteRestaurantMutation.isPending && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}