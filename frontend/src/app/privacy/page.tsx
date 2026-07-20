import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "@/components/marketing/site-header";
import { SiteFooter } from "@/components/marketing/site-footer";
import { GlassPanel } from "@/components/ui/glass-panel";
import { APP_NAME } from "@/lib/brand";

export const metadata: Metadata = {
  title: `Privacy Policy — ${APP_NAME}`,
  description:
    "How VideoMatch collects, uses, protects, and shares your information — and the choices and rights you have over your data.",
};

const LAST_UPDATED = "July 9, 2026";

type Section = {
  id: string;
  title: string;
  body: React.ReactNode;
};

const sections: Section[] = [
  {
    id: "overview",
    title: "1. Overview",
    body: (
      <>
        <p>
          This Privacy Policy explains how {APP_NAME} (&quot;we&quot;, &quot;us&quot;, or
          &quot;our&quot;) collects, uses, and safeguards your information when you use our
          website, apps, and services (collectively, the &quot;Service&quot;). By using the
          Service, you agree to the practices described here.
        </p>
        <p>
          We built {APP_NAME} around privacy by design: you stay in control of what you
          share, and we only collect what we need to give you a safe, high-quality
          experience.
        </p>
      </>
    ),
  },
  {
    id: "information-we-collect",
    title: "2. Information we collect",
    body: (
      <>
        <p>We collect information in the following ways:</p>
        <ul className="mt-3 list-disc space-y-2 pl-5">
          <li>
            <span className="text-ink">Information you provide</span> — account details
            (name, email, phone), profile content, intro reels, voice snapshots, photos,
            preferences, and messages you send through the Service.
          </li>
          <li>
            <span className="text-ink">Verification data</span> — signals used for our
            verification ladder, such as email and phone confirmation and optional photo
            liveness checks.
          </li>
          <li>
            <span className="text-ink">Usage information</span> — how you interact with the
            Service, including device and log data, approximate location, and diagnostics.
          </li>
          <li>
            <span className="text-ink">Payment information</span> — processed by our payment
            providers; we do not store full card numbers.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "how-we-use",
    title: "3. How we use your information",
    body: (
      <>
        <p>We use your information to:</p>
        <ul className="mt-3 list-disc space-y-2 pl-5">
          <li>Provide, maintain, and improve the Service.</li>
          <li>Create introductions and power matching, themed events, and video moments.</li>
          <li>Verify identity and keep the community safe from abuse and fraud.</li>
          <li>Personalize your experience — which you can control in your settings.</li>
          <li>Communicate with you about updates, security, and support.</li>
          <li>Comply with legal obligations and enforce our terms.</li>
        </ul>
      </>
    ),
  },
  {
    id: "ai-personalization",
    title: "4. AI and personalization",
    body: (
      <p>
        {APP_NAME} may use algorithmic and AI-assisted personalization to suggest
        introductions and improve relevance. You control whether AI personalization uses
        your activity, and you can adjust or turn it off at any time from your privacy
        settings.
      </p>
    ),
  },
  {
    id: "sharing",
    title: "5. How we share information",
    body: (
      <>
        <p>
          We do not sell your personal information. We share information only in limited
          circumstances:
        </p>
        <ul className="mt-3 list-disc space-y-2 pl-5">
          <li>
            <span className="text-ink">With other members</span> — the profile content you
            choose to make visible.
          </li>
          <li>
            <span className="text-ink">With service providers</span> — vendors who help us
            operate the Service (e.g., hosting, payments, moderation) under strict
            confidentiality obligations.
          </li>
          <li>
            <span className="text-ink">For legal and safety reasons</span> — when required
            by law or to protect the rights and safety of our members.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "your-choices",
    title: "6. Your rights and choices",
    body: (
      <>
        <p>Depending on where you live, you may have the right to:</p>
        <ul className="mt-3 list-disc space-y-2 pl-5">
          <li>Access, correct, or delete your personal information.</li>
          <li>Download a copy of your data.</li>
          <li>Object to or restrict certain processing, including personalization.</li>
          <li>Withdraw consent where processing is based on consent.</li>
        </ul>
        <p className="mt-3">
          You can manage most of these directly in your account settings, or contact us to
          make a request.
        </p>
      </>
    ),
  },
  {
    id: "security",
    title: "7. Data security and retention",
    body: (
      <p>
        We use administrative, technical, and physical safeguards designed to protect your
        information. No system is perfectly secure, but we work continuously to keep your
        data safe. We retain information only for as long as needed to provide the Service
        and to meet legal, safety, and business requirements.
      </p>
    ),
  },
  {
    id: "children",
    title: "8. Children's privacy",
    body: (
      <p>
        {APP_NAME} is intended only for adults aged 18 and older. We do not knowingly
        collect information from anyone under 18. If we learn that we have, we will delete
        it.
      </p>
    ),
  },
  {
    id: "changes",
    title: "9. Changes to this policy",
    body: (
      <p>
        We may update this Privacy Policy from time to time. When we make material changes,
        we will notify you through the Service or by other means. Your continued use of the
        Service after changes take effect means you accept the updated policy.
      </p>
    ),
  },
  {
    id: "contact",
    title: "10. Contact us",
    body: (
      <p>
        If you have questions about this policy or your data, please{" "}
        <Link href="/contact" className="text-accent transition-colors hover:text-ink">
          get in touch
        </Link>
        . We&apos;re based in Tampa, Florida, United States.
      </p>
    ),
  },
];

export default function PrivacyPage() {
  return (
    <>
      <SiteHeader />
      <main className="pt-28 pb-24">
        <section className="mx-auto max-w-3xl px-6 text-center">
          <p className="text-sm font-medium uppercase tracking-[0.2em] text-accent">
            Legal
          </p>
          <h1 className="font-display mt-4 text-4xl text-ink md:text-5xl">
            Privacy Policy
          </h1>
          <p className="mt-4 text-sm text-ink-muted">Last updated: {LAST_UPDATED}</p>
        </section>

        <section className="mx-auto mt-12 max-w-3xl px-6">
          <GlassPanel className="p-8 md:p-12">
            <nav aria-label="Table of contents" className="mb-10">
              <p className="text-xs font-medium uppercase tracking-[0.2em] text-ink-muted">
                On this page
              </p>
              <ul className="mt-4 grid gap-2 sm:grid-cols-2">
                {sections.map((section) => (
                  <li key={section.id}>
                    <a
                      href={`#${section.id}`}
                      className="text-sm text-ink transition-colors hover:text-accent"
                    >
                      {section.title}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>

            <div className="space-y-10">
              {sections.map((section) => (
                <section key={section.id} id={section.id} className="scroll-mt-28">
                  <h2 className="font-display text-xl text-ink md:text-2xl">
                    {section.title}
                  </h2>
                  <div className="mt-4 space-y-3 text-ink-muted leading-relaxed">
                    {section.body}
                  </div>
                </section>
              ))}
            </div>
          </GlassPanel>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
