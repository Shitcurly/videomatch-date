import type { Metadata } from "next";
import { MarketingPage } from "@/components/marketing/marketing-page";
import { APP_NAME } from "@/lib/brand";

export const metadata: Metadata = {
  title: `Privacy Policy — ${APP_NAME}`,
  description: `How ${APP_NAME} collects, uses, and protects your personal information.`,
};

const LAST_UPDATED = "July 8, 2026";

const sections = [
  {
    heading: "Information we collect",
    body: "We collect the details you provide when you create a profile — such as your name, email, date of birth, gender, photos, intro reel, and preferences — along with basic usage data needed to operate the service (device, log, and interaction data).",
  },
  {
    heading: "How we use your information",
    body: "We use your information to create curated introductions, run salons, keep the community safe, process payments, and improve the product. We do not sell your personal information.",
  },
  {
    heading: "What others can see",
    body: "Your first name, age, photos, intro reel, and profile details are shown to other members as part of matchmaking. You control your photos and can remove them at any time. Media is reviewed before it is shown to others.",
  },
  {
    heading: "Sharing with third parties",
    body: "We share data only with the service providers that help us operate — for example, payment processing and video hosting — under agreements that protect your information. We may also disclose information where required by law.",
  },
  {
    heading: "Your choices and rights",
    body: "You can access, update, or delete your profile information at any time from your settings, and you can request deletion of your account. Depending on where you live, you may have additional rights over your data.",
  },
  {
    heading: "Data retention & security",
    body: "We retain your information for as long as your account is active and as needed to provide the service and meet legal obligations. We use reasonable technical and organizational measures to protect it.",
  },
  {
    heading: "Contact us",
    body: "Questions about this policy or your data? Email privacy@videomatch.date.",
  },
];

export default function PrivacyPage() {
  return (
    <MarketingPage
      eyebrow="Legal"
      title="Privacy Policy"
      intro={`This policy explains how ${APP_NAME} collects, uses, and protects your personal information. Last updated ${LAST_UPDATED}.`}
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
