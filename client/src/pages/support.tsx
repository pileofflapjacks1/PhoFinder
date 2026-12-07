import { Link } from 'wouter';

// The App Store "Support URL" points here, so it must say how to reach you.
const contactEmail = import.meta.env.VITE_CONTACT_EMAIL as string | undefined;

function Question({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-2">
      <h2 className="text-lg font-semibold">{title}</h2>
      <div className="text-neutral-dark">{children}</div>
    </section>
  );
}

export default function SupportPage() {
  return (
    <main className="container mx-auto max-w-3xl px-4 py-10">
      <h1 className="mb-6 text-3xl font-bold">Support</h1>

      <div className="space-y-6 leading-relaxed">
        <section className="rounded-lg bg-primary/5 p-4">
          <h2 className="text-lg font-semibold">Contact us</h2>
          {contactEmail ? (
            <p>
              Questions, problems or feedback? Email{' '}
              <a className="text-primary underline" href={`mailto:${contactEmail}`}>
                {contactEmail}
              </a>{' '}
              and we'll get back to you.
            </p>
          ) : (
            <p>Questions, problems or feedback? Contact the PhoFinder team.</p>
          )}
        </section>

        <Question title="How do I write a review?">
          Open a restaurant and tap <strong>Write a Review</strong>. You'll need an account, and you rate the broth,
          meat, noodles and greens as well as the overall experience.
        </Question>

        <Question title="How do I report a review or block someone?">
          Tap the <strong>…</strong> menu on any review and choose <strong>Report review</strong> or{' '}
          <strong>Block</strong>. Reports go to our moderators, and a review you report is hidden from you right away.
          Blocking hides all of that person's reviews from you. To unblock someone, open your account menu and choose{' '}
          <strong>Blocked users</strong>.
        </Question>

        <Question title="How do I delete my account?">
          Open your account menu (your initials at the top right) and choose <strong>Delete account</strong>. This
          permanently deletes your account and your reviews, reports, blocks and followed restaurants.
        </Question>

        <Question title="Why does PhoFinder ask for my location?">
          Only to show pho restaurants near you, when you ask for them. Your location isn't stored. You can turn
          location access off at any time in your iPhone's Settings, under PhoFinder.
        </Question>

        <Question title="How do notifications work?">
          In the iPhone app, tap <strong>Follow</strong> on a restaurant to be notified when someone reviews it. To turn
          notifications off, go to your iPhone's Settings, then PhoFinder, then Notifications.
        </Question>

        <Question title="A restaurant is missing or its details are wrong">
          {contactEmail ? (
            <>
              Email{' '}
              <a className="text-primary underline" href={`mailto:${contactEmail}`}>
                {contactEmail}
              </a>{' '}
              with the restaurant's name and address, and we'll add or fix it.
            </>
          ) : (
            <>Let the PhoFinder team know the restaurant's name and address, and we'll add or fix it.</>
          )}
        </Question>

        <p className="text-sm text-muted-foreground">
          See also our{' '}
          <Link href="/terms" className="underline">
            Terms of Use
          </Link>{' '}
          and{' '}
          <Link href="/privacy" className="underline">
            Privacy Policy
          </Link>
          .
        </p>
      </div>
    </main>
  );
}
