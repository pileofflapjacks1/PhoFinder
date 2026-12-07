import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import TermsContent from '@/components/terms-content';

// Opens the Terms of Use in a dialog, so reading them doesn't leave the form
// you're filling in (a new tab isn't an option inside the iPhone app).
export default function TermsDialog({ children }: { children: React.ReactNode }) {
  return (
    <Dialog>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Terms of Use</DialogTitle>
        </DialogHeader>
        <TermsContent />
      </DialogContent>
    </Dialog>
  );
}
