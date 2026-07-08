import type { Metadata } from "next";
import { MarketingPage } from "@/components/marketing/marketing-page";
import { APP_NAME } from "@/lib/brand";

export const metadata: Metadata = {
  title: `Terms of Service — ${APP_NAME}`,
  description: `The terms that govern your use of ${APP_NAME}.`,
};

const LAST_UPDATED = "July 8, 2026";

const sections = [
  {
    heading: "Acceptance of terms",
    body: "By creating an account or using VideoMatch, you agree to these terms. If you do not agree, please do not use the service.",
  },
  {
    heading: "Eligibility",
    body: "You must be at least 18 years old to use VideoMatch. You may only maintain one account, and the information you provide must be accurate and your own.",
  },
  {
    heading: "Membership & payments",
    body: "Some features require a paid membership or event ticket. Fees, billing cycles, and what each plan includes are shown at checkout. Paid subscriptions renew until cancelled.",
  },
  {
    heading: "Community conduct",
    body: "Treat other members with respect. You may not harass, impersonate, solicit, or share unlawful, harmful, or explicit content. We may remove content and suspend or terminate accounts that violate these rules.",
  },
  {
    heading: "Content you share",
    body: "You keep ownership of the photos, reels, and messages you share, and you grant us the limited rights needed to display them within the service. Media may be reviewed for safety before it is shown to others.",
  },
  {
    heading: "Safety & no guarantees",
    body: "We provide tools to help you connect safely, but we do not conduct criminal background checks and cannot guarantee the conduct of any member. You are responsible for your interactions — meet safely and use good judgment.",
  },
  {
    heading: "Termination",
    body: "You may stop using VideoMatch and delete your account at any time. We may suspend or end access if these terms are violated or to protect the community.",
  },
  {
    heading: "Changes & contact",
    body: "We may update these terms and will note the effective date above. Questions? Email hello@videomatch.date.",
  },
];

export default function TermsPage() {
  return (
    <MarketingPage
      eyebrow="Legal"
      title="Terms of Service"
      intro={`These terms govern your use of ${APP_NAME}. Last updated ${LAST_UPDATED}.`}
    >
      {sections.map((s) => (
        <section key={s.heading}>
          <h2 className="font-display text-xl text-ink">{s.heading}</h2>
          <p className="mt-2 leading-relaxed text-ink-muted">{s.body}</p>
        </section>
      ))}

      <p className="border-t border-accent-soft/60 pt-6 text-sm leading-relaxed text-ink-muted">
        This page is a plain-language template and does not constitute legal advice. Please
        have it reviewed by qualified counsel before launch.
      </p>
    </MarketingPage>
  );
}
