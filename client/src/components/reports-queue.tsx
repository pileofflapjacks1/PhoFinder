import { useEffect, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Bell, Check, Loader2, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { REPORT_REASON_LABELS } from '@/components/review-actions';
import { useToast } from '@/hooks/use-toast';
import { apiErrorMessage } from '@/lib/api-error';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { enablePush, pushAllowed, pushSupported } from '@/lib/push';
import type { ReportedReview } from '@shared/schema';

// Admin queue of reviews that users reported. Apple expects reports to be
// acted on promptly (within 24 hours), so open reports are listed first.
// In the iPhone app, lets an admin turn on notifications for new reports.
function ReportAlertsButton() {
  const { toast } = useToast();
  const [allowed, setAllowed] = useState<boolean | null>(null);

  useEffect(() => {
    pushAllowed().then(setAllowed);
  }, []);

  if (!pushSupported || allowed === null) return null;
  if (allowed) {
    return (
      <span className="flex items-center text-sm text-muted-foreground">
        <Bell className="mr-1 h-4 w-4" /> Report alerts on
      </span>
    );
  }
  return (
    <Button
      variant="outline"
      size="sm"
      onClick={async () => {
        const granted = await enablePush();
        setAllowed(granted);
        toast(
          granted
            ? { title: 'Report alerts on', description: "You'll get a notification when a review is reported." }
            : { title: 'Notifications are off', description: 'Turn them on in Settings > PhoFinder > Notifications.' },
        );
      }}
    >
      <Bell className="mr-2 h-4 w-4" /> Turn on report alerts
    </Button>
  );
}

export default function ReportsQueue() {
  const { toast } = useToast();
  const { data: reported, isLoading } = useQuery<ReportedReview[]>({
    queryKey: ['/api/admin/reports'],
    staleTime: 0,
  });

  const onError = (error: Error) =>
    toast({ title: 'Something went wrong', description: apiErrorMessage(error), variant: 'destructive' });

  const removeMutation = useMutation({
    mutationFn: (reviewId: number) => apiRequest('DELETE', `/api/admin/reviews/${reviewId}`),
    onSuccess: () => {
      toast({ title: 'Review removed' });
      // Ratings and review lists everywhere may have changed.
      queryClient.invalidateQueries();
    },
    onError,
  });

  const dismissMutation = useMutation({
    mutationFn: (reviewId: number) => apiRequest('POST', `/api/admin/reviews/${reviewId}/dismiss-reports`),
    onSuccess: () => {
      toast({ title: 'Reports dismissed', description: 'The review stays up.' });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/reports'] });
    },
    onError,
  });

  const busy = (reviewId: number) =>
    (removeMutation.isPending && removeMutation.variables === reviewId) ||
    (dismissMutation.isPending && dismissMutation.variables === reviewId);

  return (
    <Card className="mb-8">
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2">
            Reported Reviews
            {reported && reported.length > 0 && <Badge variant="destructive">{reported.length}</Badge>}
          </CardTitle>
          <ReportAlertsButton />
        </div>
        <CardDescription>Remove reviews that break the rules, or dismiss reports to keep them up.</CardDescription>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="flex justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin" />
          </div>
        ) : !reported || reported.length === 0 ? (
          <p className="py-4 text-center text-sm text-muted-foreground">No open reports.</p>
        ) : (
          <div className="space-y-4">
            {reported.map(({ review, reports }) => (
              <div key={review.id} className="rounded-lg border p-4" data-testid={`reported-review-${review.id}`}>
                <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
                  <p className="font-medium">
                    {review.username} on {review.restaurantName}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {review.overallRating}/5 · visited {new Date(review.visitDate).toLocaleDateString()}
                  </p>
                </div>
                <p className="mb-3 whitespace-pre-wrap text-sm">
                  {review.comment || <span className="italic text-muted-foreground">No comment</span>}
                </p>

                <ul className="mb-4 space-y-1 text-sm">
                  {reports.map((report) => (
                    <li key={report.id}>
                      <span className="font-medium">{REPORT_REASON_LABELS[report.reason]}</span>
                      {' · '}
                      <span className="text-muted-foreground">
                        {report.reporterUsername}, {new Date(report.createdAt).toLocaleString()}
                      </span>
                      {report.details && <p className="ml-4 text-muted-foreground">“{report.details}”</p>}
                    </li>
                  ))}
                </ul>

                <div className="flex gap-2">
                  <Button
                    variant="destructive"
                    size="sm"
                    disabled={busy(review.id)}
                    onClick={() => removeMutation.mutate(review.id)}
                  >
                    <Trash2 className="mr-2 h-4 w-4" /> Remove review
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={busy(review.id)}
                    onClick={() => dismissMutation.mutate(review.id)}
                  >
                    <Check className="mr-2 h-4 w-4" /> Keep review
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
