import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import PrivacyContent from '@/components/privacy-content';
import TermsContent from '@/components/terms-content';

// Opens a legal document in a dialog, so reading it doesn't leave the form
// you're filling in (a new tab isn't an option inside the iPhone app).
function LegalDialog({
  title,
  content,
  children,
}: {
  title: string;
  content: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <Dialog>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        {content}
      </DialogContent>
    </Dialog>
  );
}

export function TermsDialog({ children }: { children: React.ReactNode }) {
  return <LegalDialog title="Terms of Use" content={<TermsContent />}>{children}</LegalDialog>;
}

export function PrivacyDialog({ children }: { children: React.ReactNode }) {
  return <LegalDialog title="Privacy Policy" content={<PrivacyContent />}>{children}</LegalDialog>;
}
