import { TERMS_VERSION } from '@shared/schema';

// Draft Terms of Use. Review them, and ideally have a lawyer look at them,
// before publishing. When you change them, update TERMS_VERSION in
// shared/schema.ts so everyone is asked to agree again.
const contactEmail = import.meta.env.VITE_CONTACT_EMAIL as string | undefined;

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-2">
      <h2 className="text-lg font-semibold">{title}</h2>
      {children}
    </section>
  );
}

export default function TermsContent() {
  const effective = new Date(`${TERMS_VERSION}T00:00:00`).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <div className="space-y-6 text-sm leading-relaxed">
      <p className="text-muted-foreground">Effective {effective}</p>

      <Section title="1. Agreeing to these terms">
        <p>
          By creating an account or using PhoFinder, you agree to these Terms of Use. If you don't agree,
          don't use the app.
        </p>
      </Section>

      <Section title="2. Your account">
        <p>
          Keep your password private. You're responsible for what happens under your account. You can delete
          your account at any time from the account menu; this also deletes your reviews.
        </p>
      </Section>

      <Section title="3. No tolerance for objectionable content or abusive users">
        <p>
          PhoFinder has <strong>zero tolerance</strong> for objectionable content and abusive behavior. When
          you post a review, you must not post anything that is:
        </p>
        <ul className="ml-5 list-disc space-y-1">
          <li>hateful, harassing, threatening, or discriminatory</li>
          <li>sexually explicit, violent, or otherwise offensive</li>
          <li>spam, advertising, or unrelated to the restaurant</li>
          <li>false or misleading, including reviews of places you haven't visited</li>
          <li>someone else's private information, or content you don't have the right to share</li>
          <li>illegal, or encouraging illegal activity</li>
        </ul>
      </Section>

      <Section title="4. Reporting, blocking, and moderation">
        <p>
          You can report any review using the ⋯ menu on it, and block users so you no longer see their reviews.
          We review reports within 24 hours. We may remove content that breaks these terms and close the
          accounts of users who post it, without notice.
        </p>
      </Section>

      <Section title="5. Your reviews">
        <p>
          You keep ownership of the reviews you post. You give PhoFinder permission to display, store, and
          share them as part of the app. Reviews are your own opinions, not PhoFinder's.
        </p>
      </Section>

      <Section title="6. Restaurant information">
        <p>
          Restaurant details, ratings, and locations may be incomplete or out of date. Check with the
          restaurant before you go.
        </p>
      </Section>

      <Section title="7. No warranty">
        <p>
          PhoFinder is provided "as is", without warranties of any kind. To the extent the law allows, we are
          not liable for any damages arising from your use of the app.
        </p>
      </Section>

      <Section title="8. Changes to these terms">
        <p>
          We may update these terms. When we do, we'll change the effective date above and ask you to agree to
          the new version before you post again.
        </p>
      </Section>

      <Section title="9. Contact">
        <p>
          {contactEmail ? (
            <>
              Questions about these terms? Email <a className="underline" href={`mailto:${contactEmail}`}>{contactEmail}</a>.
            </>
          ) : (
            <>Questions about these terms? Contact the PhoFinder team.</>
          )}
        </p>
      </Section>
    </div>
  );
}
