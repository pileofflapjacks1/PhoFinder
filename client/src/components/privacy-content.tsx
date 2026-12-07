// Draft Privacy Policy, written to match what the app does today. If you add
// analytics, ads, a newsletter, photo uploads or any other data collection,
// update this text, PRIVACY_EFFECTIVE_DATE, and your App Store privacy answers.
// Have a lawyer review it before publishing.
export const PRIVACY_EFFECTIVE_DATE = '2026-12-07';

const contactEmail = import.meta.env.VITE_CONTACT_EMAIL as string | undefined;

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-2">
      <h2 className="text-lg font-semibold">{title}</h2>
      {children}
    </section>
  );
}

function Contact() {
  return contactEmail ? (
    <>
      email <a className="underline" href={`mailto:${contactEmail}`}>{contactEmail}</a>
    </>
  ) : (
    <>contact the PhoFinder team</>
  );
}

export default function PrivacyContent() {
  const effective = new Date(`${PRIVACY_EFFECTIVE_DATE}T00:00:00`).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <div className="space-y-6 text-sm leading-relaxed">
      <p className="text-muted-foreground">Effective {effective}</p>

      <p>
        This policy explains what information PhoFinder collects when you use our website or iPhone app, how we
        use it, and the choices you have. <strong>We don't sell your information, show ads, or use analytics or
        tracking tools.</strong>
      </p>

      <Section title="1. Information you give us">
        <ul className="ml-5 list-disc space-y-1">
          <li>
            <strong>Account details:</strong> your username, email address, and password. Your password is stored
            only in a scrambled (hashed) form that can't be turned back into the password.
          </li>
          <li>
            <strong>Reviews:</strong> your ratings, comments, and visit date. Reviews are public and shown with
            your username.
          </li>
          <li>
            <strong>Reports:</strong> when you report a review, the reason and any details you add. Only our
            admins see reports; the person you reported isn't told who reported them.
          </li>
          <li>
            <strong>Blocks:</strong> the list of users you've blocked. It's private to you.
          </li>
          <li>
            <strong>Terms agreement:</strong> which version of our Terms of Use you agreed to, and when.
          </li>
          <li>
            <strong>Followed restaurants:</strong> in the iPhone app, the restaurants you follow to hear about new
            reviews. It's private to you.
          </li>
        </ul>
      </Section>

      <Section title="2. Information collected when you use PhoFinder">
        <ul className="ml-5 list-disc space-y-1">
          <li>
            <strong>Location:</strong> only if you allow it, when you use features like "Near Me" or the map. Your
            location is sent with that request to find nearby restaurants and is <strong>not stored</strong>. You
            can turn location access off at any time in your browser or phone settings.
          </li>
          <li>
            <strong>Login information:</strong> on the website, a cookie keeps you logged in for up to 24 hours.
            In the iPhone app, a login token is stored on your device until you log out or delete your account.
          </li>
          <li>
            <strong>Notifications:</strong> in the iPhone app, if you allow notifications, a notification token
            for your device, linked to your account so we can send you alerts about restaurants you follow. We
            remove it when you log out or delete your account. You can turn notifications off at any time in your
            phone's Settings.
          </li>
          <li>
            <strong>Technical logs:</strong> our server logs which pages and features are requested, without
            personal details. Our hosting provider may keep standard technical logs, such as IP addresses, for
            security and reliability.
          </li>
        </ul>
      </Section>

      <Section title="3. How we use your information">
        <ul className="ml-5 list-disc space-y-1">
          <li>To run your account and log you in</li>
          <li>To show reviews and restaurant ratings</li>
          <li>To find restaurants near you when you ask</li>
          <li>To send notifications you've asked for, such as new reviews of restaurants you follow</li>
          <li>To handle reports, enforce our Terms of Use, and keep PhoFinder safe</li>
        </ul>
      </Section>

      <Section title="4. Who we share it with">
        <ul className="ml-5 list-disc space-y-1">
          <li>
            <strong>Everyone, for reviews:</strong> your username and reviews are public.
          </li>
          <li>
            <strong>Service providers:</strong> companies that host our servers and database process your
            information on our behalf, only to run PhoFinder.
          </li>
          <li>
            <strong>Apple Maps:</strong> maps are provided by Apple (MapKit), which receives your IP address and
            the map area you view. If you tap <strong>Directions</strong>, the Apple Maps app or website opens with
            the restaurant's location. Apple's use of this information is covered by the{' '}
            <a className="underline" href="https://www.apple.com/legal/privacy/" target="_blank" rel="noreferrer">
              Apple Privacy Policy
            </a>
            .
          </li>
          <li>
            <strong>Apple Push Notification service:</strong> notifications are delivered by Apple, which receives
            your device's notification token and the notification's text.
          </li>
          <li>
            <strong>Image hosts:</strong> some images are loaded from Unsplash, which receives your IP address as
            part of loading them.
          </li>
          <li>
            <strong>When required by law:</strong> we may share information if the law requires it, or to protect
            the safety of our users or others.
          </li>
        </ul>
      </Section>

      <Section title="5. How long we keep it">
        <p>
          We keep your information while you have an account. When you delete your account, we immediately delete
          your account details, reviews, reports, blocks, followed restaurants, notification tokens, and login
          sessions. Copies may remain in backups for a
          limited time before they are overwritten.
        </p>
      </Section>

      <Section title="6. Your choices and rights">
        <ul className="ml-5 list-disc space-y-1">
          <li>
            <strong>Delete your account</strong> at any time: open the account menu and choose{' '}
            <strong>Delete account</strong>.
          </li>
          <li>
            <strong>Turn off location</strong> in your browser or phone settings.
          </li>
          <li>
            Depending on where you live, you may have the right to access, correct, or delete your information, or
            to object to how we use it. To make a request, <Contact />.
          </li>
        </ul>
      </Section>

      <Section title="7. Security">
        <p>
          We protect your information with measures such as hashed passwords and login tokens, and encrypted
          connections. No system is perfectly secure, but we work to keep your information safe.
        </p>
      </Section>

      <Section title="8. Children">
        <p>
          PhoFinder isn't intended for children under 13, and we don't knowingly collect information from them. If
          you believe a child has given us information, <Contact /> and we'll delete it.
        </p>
      </Section>

      <Section title="9. Changes to this policy">
        <p>
          If we change this policy, we'll update the effective date above. If the changes are significant, we'll
          let you know in the app.
        </p>
      </Section>

      <Section title="10. Contact">
        <p>
          Questions about your privacy? <Contact />.
        </p>
      </Section>
    </div>
  );
}
