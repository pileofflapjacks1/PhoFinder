import { useState } from 'react';
import { useLocation } from 'wouter';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/hooks/use-auth';

// Errors from apiRequest look like `403: {"message":"..."}`; show just the message.
function errorText(error: Error) {
  const json = error.message.replace(/^\d+:\s*/, '');
  try {
    return JSON.parse(json).message ?? error.message;
  } catch {
    return json;
  }
}

interface DeleteAccountDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function DeleteAccountDialog({ open, onOpenChange }: DeleteAccountDialogProps) {
  const { deleteAccountMutation } = useAuth();
  const [, setLocation] = useLocation();
  const [password, setPassword] = useState('');

  const handleOpenChange = (next: boolean) => {
    if (!next) {
      setPassword('');
      deleteAccountMutation.reset();
    }
    onOpenChange(next);
  };

  const handleDelete = (e: React.FormEvent) => {
    e.preventDefault();
    deleteAccountMutation.mutate(password, {
      onSuccess: () => {
        handleOpenChange(false);
        setLocation('/');
      },
    });
  };

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogContent>
        <form onSubmit={handleDelete}>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete your account?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently deletes your account and all of your reviews. It can't be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <div className="space-y-2 py-4">
            <Label htmlFor="delete-account-password">Enter your password to confirm</Label>
            <Input
              id="delete-account-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            {deleteAccountMutation.error && (
              <p className="text-sm text-red-600">{errorText(deleteAccountMutation.error)}</p>
            )}
          </div>

          <AlertDialogFooter>
            <AlertDialogCancel type="button">Cancel</AlertDialogCancel>
            <Button
              type="submit"
              variant="destructive"
              disabled={!password || deleteAccountMutation.isPending}
            >
              {deleteAccountMutation.isPending ? 'Deleting…' : 'Delete account'}
            </Button>
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  );
}
