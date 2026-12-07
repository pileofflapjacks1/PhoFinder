import { useLocation } from 'wouter';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Bell, BellRing } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/use-auth';
import { useToast } from '@/hooks/use-toast';
import { apiErrorMessage } from '@/lib/api-error';
import { enablePush, pushSupported } from '@/lib/push';
import { apiRequest, queryClient } from '@/lib/queryClient';

// "Follow" a restaurant to get a notification when someone reviews it. Only in
// the iPhone app, which is where notifications arrive.
export default function FollowButton({ restaurantId, restaurantName }: { restaurantId: number; restaurantName: string }) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [, setLocation] = useLocation();

  const { data: follows } = useQuery<number[]>({
    queryKey: ['/api/user/follows'],
    enabled: pushSupported && !!user,
  });
  const following = follows?.includes(restaurantId) ?? false;

  const mutation = useMutation({
    mutationFn: async () => {
      if (following) {
        await apiRequest('DELETE', `/api/restaurants/${restaurantId}/follow`);
        return { followed: false, allowed: true };
      }
      // Ask for notification permission here, when it's clearly useful.
      const allowed = await enablePush();
      await apiRequest('POST', `/api/restaurants/${restaurantId}/follow`);
      return { followed: true, allowed };
    },
    onSuccess: ({ followed, allowed }) => {
      queryClient.invalidateQueries({ queryKey: ['/api/user/follows'] });
      if (!followed) {
        toast({ title: `Unfollowed ${restaurantName}` });
      } else if (allowed) {
        toast({ title: `Following ${restaurantName}`, description: "We'll let you know when someone reviews it." });
      } else {
        toast({
          title: `Following ${restaurantName}`,
          description: 'Notifications are off. Turn them on in Settings > PhoFinder > Notifications to hear about new reviews.',
        });
      }
    },
    onError: (error: Error) => {
      toast({ title: 'Something went wrong', description: apiErrorMessage(error), variant: 'destructive' });
    },
  });

  if (!pushSupported) return null;

  return (
    <Button
      variant={following ? 'secondary' : 'outline'}
      size="sm"
      disabled={mutation.isPending}
      onClick={() => (user ? mutation.mutate() : setLocation('/auth'))}
      aria-pressed={following}
    >
      {following ? <BellRing className="mr-2 h-4 w-4" /> : <Bell className="mr-2 h-4 w-4" />}
      {following ? 'Following' : 'Follow'}
    </Button>
  );
}
