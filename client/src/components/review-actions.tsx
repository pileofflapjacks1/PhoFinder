import { useState } from 'react';
import { useLocation } from 'wouter';
import { useMutation } from '@tanstack/react-query';
import { Ban, Flag, MoreHorizontal } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Textarea } from '@/components/ui/textarea';
import { useAuth } from '@/hooks/use-auth';
import { useToast } from '@/hooks/use-toast';
import { apiErrorMessage } from '@/lib/api-error';
import { apiRequest, invalidateReviewLists, queryClient } from '@/lib/queryClient';
import { REPORT_REASONS, type ReportReason, type ReviewWithDetails } from '@shared/schema';

export const REPORT_REASON_LABELS: Record<ReportReason, string> = {
  spam: 'Spam or advertising',
  offensive: 'Offensive, hateful or abusive',
  off_topic: "Not about this restaurant",
  other: 'Something else',
};

// "..." menu on a review with Report and Block. Hidden on your own reviews.
export default function ReviewActions({ review }: { review: ReviewWithDetails }) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [reportOpen, setReportOpen] = useState(false);
  const [blockOpen, setBlockOpen] = useState(false);
  const [reason, setReason] = useState<ReportReason | ''>('');
  const [details, setDetails] = useState('');

  const reportMutation = useMutation({
    mutationFn: () =>
      apiRequest('POST', `/api/reviews/${review.id}/report`, {
        reason,
        details: details.trim() || undefined,
      }),
    onSuccess: () => {
      setReportOpen(false);
      toast({
        title: 'Report sent',
        description: "Thanks for letting us know. We'll look into it, and the review is now hidden for you.",
      });
      invalidateReviewLists();
    },
  });

  const blockMutation = useMutation({
    mutationFn: () => apiRequest('POST', `/api/users/${review.userId}/block`),
    onSuccess: () => {
      setBlockOpen(false);
      toast({
        title: `${review.username} blocked`,
        description: "You won't see their reviews anymore.",
      });
      invalidateReviewLists();
      queryClient.invalidateQueries({ queryKey: ['/api/user/blocks'] });
    },
    onError: (error: Error) => {
      setBlockOpen(false);
      toast({ title: 'Could not block user', description: apiErrorMessage(error), variant: 'destructive' });
    },
  });

  if (user && user.id === review.userId) return null;

  // Reporting and blocking need an account, so send guests to log in.
  const requireLogin = (open: () => void) => () => {
    if (!user) {
      setLocation('/auth');
      return;
    }
    open();
  };

  const openReport = () => {
    setReason('');
    setDetails('');
    reportMutation.reset();
    setReportOpen(true);
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" className="h-8 w-8" aria-label="Review options">
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem className="cursor-pointer" onSelect={requireLogin(openReport)}>
            <Flag className="mr-2 h-4 w-4" />
            Report review
          </DropdownMenuItem>
          <DropdownMenuItem className="cursor-pointer" onSelect={requireLogin(() => setBlockOpen(true))}>
            <Ban className="mr-2 h-4 w-4" />
            Block {review.username}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={reportOpen} onOpenChange={setReportOpen}>
        <DialogContent>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              reportMutation.mutate();
            }}
          >
            <DialogHeader>
              <DialogTitle>Report review</DialogTitle>
              <DialogDescription>
                Why are you reporting {review.username}'s review? An admin will look at it.
              </DialogDescription>
            </DialogHeader>

            <RadioGroup
              className="py-4"
              value={reason}
              onValueChange={(value) => setReason(value as ReportReason)}
            >
              {REPORT_REASONS.map((value) => (
                <div key={value} className="flex items-center space-x-2">
                  <RadioGroupItem value={value} id={`report-${review.id}-${value}`} />
                  <Label htmlFor={`report-${review.id}-${value}`}>{REPORT_REASON_LABELS[value]}</Label>
                </div>
              ))}
            </RadioGroup>

            <div className="space-y-2 pb-4">
              <Label htmlFor={`report-${review.id}-details`}>Details (optional)</Label>
              <Textarea
                id={`report-${review.id}-details`}
                maxLength={500}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
              />
            </div>

            {reportMutation.error && (
              <p className="pb-4 text-sm text-red-600">{apiErrorMessage(reportMutation.error)}</p>
            )}

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setReportOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={!reason || reportMutation.isPending}>
                {reportMutation.isPending ? 'Sending…' : 'Send report'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={blockOpen} onOpenChange={setBlockOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Block {review.username}?</AlertDialogTitle>
            <AlertDialogDescription>
              You won't see their reviews anymore. You can unblock them from Blocked users in your account menu.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                blockMutation.mutate();
              }}
              disabled={blockMutation.isPending}
            >
              {blockMutation.isPending ? 'Blocking…' : 'Block'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
