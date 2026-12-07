import { useMutation, useQuery } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { apiErrorMessage } from '@/lib/api-error';
import { apiRequest, invalidateReviewLists, queryClient } from '@/lib/queryClient';
import type { BlockedUser } from '@shared/schema';

interface BlockedUsersDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function BlockedUsersDialog({ open, onOpenChange }: BlockedUsersDialogProps) {
  const { toast } = useToast();
  const { data: blocked, isLoading } = useQuery<BlockedUser[]>({
    queryKey: ['/api/user/blocks'],
    enabled: open,
  });

  const unblockMutation = useMutation({
    mutationFn: (user: BlockedUser) => apiRequest('DELETE', `/api/users/${user.id}/block`),
    onSuccess: (_res, user) => {
      toast({ title: `${user.username} unblocked` });
      queryClient.invalidateQueries({ queryKey: ['/api/user/blocks'] });
      invalidateReviewLists();
    },
    onError: (error: Error) => {
      toast({ title: 'Could not unblock', description: apiErrorMessage(error), variant: 'destructive' });
    },
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Blocked users</DialogTitle>
          <DialogDescription>You don't see reviews from people you've blocked.</DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <div className="flex justify-center py-6">
            <Loader2 className="h-6 w-6 animate-spin" />
          </div>
        ) : !blocked || blocked.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">You haven't blocked anyone.</p>
        ) : (
          <ul className="divide-y">
            {blocked.map((user) => (
              <li key={user.id} className="flex items-center justify-between py-3">
                <span className="font-medium">{user.username}</span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={unblockMutation.isPending && unblockMutation.variables?.id === user.id}
                  onClick={() => unblockMutation.mutate(user)}
                >
                  Unblock
                </Button>
              </li>
            ))}
          </ul>
        )}
      </DialogContent>
    </Dialog>
  );
}
