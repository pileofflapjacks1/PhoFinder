import { useMutation } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { TermsDialog } from '@/components/legal-dialog';
import { useToast } from '@/hooks/use-toast';
import { apiErrorMessage } from '@/lib/api-error';
import { apiRequest, queryClient } from '@/lib/queryClient';
import type { User } from '@shared/schema';

// Shown before posting to users who haven't agreed to the current Terms of
// Use: accounts made before the terms existed, or after the terms change.
export default function AcceptTermsCard({ onCancel }: { onCancel: () => void }) {
  const { toast } = useToast();
  const acceptMutation = useMutation({
    mutationFn: async () => (await apiRequest('POST', '/api/user/accept-terms')).json(),
    onSuccess: (user: User) => queryClient.setQueryData(['/api/user'], user),
    onError: (error: Error) =>
      toast({ title: 'Something went wrong', description: apiErrorMessage(error), variant: 'destructive' }),
  });

  return (
    <Card className="mx-auto max-w-xl">
      <CardHeader>
        <CardTitle>Before you post</CardTitle>
        <CardDescription>Please read and agree to our Terms of Use.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        <p>
          PhoFinder has zero tolerance for objectionable content and abusive users. Reviews must be honest,
          about the restaurant, and free of hate, harassment, explicit content, and spam.
        </p>
        <TermsDialog>
          <button type="button" className="text-primary underline">
            Read the full Terms of Use
          </button>
        </TermsDialog>
      </CardContent>
      <CardFooter className="flex justify-end gap-2">
        <Button variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button onClick={() => acceptMutation.mutate()} disabled={acceptMutation.isPending}>
          {acceptMutation.isPending ? 'Saving…' : 'I agree'}
        </Button>
      </CardFooter>
    </Card>
  );
}
