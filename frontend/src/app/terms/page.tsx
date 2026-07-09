import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "@/components/marketing/site-header";
import { SiteFooter } from "@/components/marketing/site-footer";
import { GlassPanel } from "@/components/ui/glass-panel";
import { APP_NAME } from "@/lib/brand";

export const metadata: Metadata = {
  title: `Terms of Service — ${APP_NAME}`,
  description:
    "The terms and conditions that govern your use of VideoMatch, including eligibility, acceptable use, subscriptions, and your responsibilities.",
};

const LAST_UPDATED = "July 9, 2026";

type Section = {
  id: string;
  title: string;
  body: React.ReactNode;
};

const sections: Section[] = [
  {
    id: "acceptance",
    title: "1. Acceptance of terms",
    body: (
      <p>
        These Terms of Service (&quot;Terms&quot;) form a binding agreement between you and
        {" "}
        {APP_NAME} (&quot;we&quot;, &quot;us&quot;, or &quot;our&quot;) and govern your use
        of our website, apps, and services (collectively, the &quot;Service&quot;). By
        creating an account or using the Service, you agree to these Terms and to our{" "}
        <Link href="/privacy" className="text-accent transition-colors hover:text-ink">
          Privacy Policy
        </Link>
        . If you do not agree, please do not use the Service.
      </p>
    ),
  },
  {
    id: "eligibility",
    title: "2. Eligibility",
    body: (
      <p>
        You must be at least 18 years old and legally able to enter into a contract to use
        {" "}
        {APP_NAME}. By using the Service, you represent that you meet these requirements and
        that the information you provide is accurate and truthful.
      </p>
    ),
  },
  {
    id: "account",
    title: "3. Your account",
    body: (
      <>
        <p>
          You are responsible for your account and for keeping your login credentials
          secure. You agree to:
        </p>
        <ul className="mt-3 list-disc space-y-2 pl-5">
          <li>Provide accurate, current, and complete information.</li>
          <li>Maintain the security of your password and account.</li>
          <li>Notify us promptly of any unauthorized use of your account.</li>
          <li>Be responsible for all activity that happens under your account.</li>
        </ul>
      </>
    ),
  },
  {
    id: "acceptable-use",
    title: "4. Acceptable use",
    body: (
      <>
        <p>To keep the community safe and welcoming, you agree not to:</p>
        <ul className="mt-3 list-disc space-y-2 pl-5">
          <li>Harass, threaten, abuse, or harm other members.</li>
          <li>Post hateful, illegal, sexually exploitative, or deceptive content.</li>
          <li>Impersonate anyone or misrepresent your identity.</li>
          <li>Solicit money, run scams, or use the Service for commercial spam.</li>
          <li>
            Share another person&apos;s private information without their consent.
          </li>
          <li>
            Attempt to disrupt, reverse engineer, or gain unauthorized access to the
            Service.
          </li>
        </ul>
        <p className="mt-3">
          Violations may result in content removal, suspension, or termination of your
          account. See our{" "}
          <Link href="/safety" className="text-accent transition-colors hover:text-ink">
            Safety
          </Link>{" "}
          page for community guidelines.
        </p>
      </>
    ),
  },
  {
    id: "content",
    title: "5. Your content",
    body: (
      <p>
        You retain ownership of the content you create, such as reels, photos, and
        messages. By posting content, you grant {APP_NAME} a limited, non-exclusive license
        to host, display, and distribute it as needed to operate the Service. You are
        responsible for your content and confirm you have the rights to share it.
      </p>
    ),
  },
  {
    id: "subscriptions",
    title: "6. Subscriptions and payments",
    body: (
      <p>
        Some features require a paid membership. Prices and benefits are shown at the point
        of purchase. Subscriptions renew automatically unless canceled before the renewal
        date, and you can manage or cancel your membership in your account settings. Except
        where required by law, payments are non-refundable.
      </p>
    ),
  },
  {
    id: "termination",
    title: "7. Suspension and termination",
    body: (
      <p>
        You may stop using the Service and delete your account at any time. We may suspend
        or terminate access if you violate these Terms, create risk for others, or where
        required by law. Certain provisions — including content licenses, disclaimers, and
        limitations of liability — survive termination.
      </p>
    ),
  },
  {
    id: "disclaimers",
    title: "8. Disclaimers",
    body: (
      <p>
        The Service is provided &quot;as is&quot; and &quot;as available&quot; without
        warranties of any kind, whether express or implied. {APP_NAME} does not conduct
        criminal background checks and is not responsible for the conduct of any member.
        Always use good judgment when meeting people online or in person.
      </p>
    ),
  },
  {
    id: "liability",
    title: "9. Limitation of liability",
    body: (
      <p>
        To the fullest extent permitted by law, {APP_NAME} and its affiliates will not be
        liable for any indirect, incidental, special, consequential, or punitive damages,
        or any loss of data, profits, or goodwill arising from your use of the Service.
      </p>
    ),
  },
  {
    id: "changes",
    title: "10. Changes to these terms",
    body: (
      <p>
        We may update these Terms from time to time. When we make material changes, we will
        notify you through the Service or by other means. Your continued use of the Service
        after changes take effect means you accept the updated Terms.
      </p>
    ),
  },
  {
    id: "contact",
    title: "11. Contact us",
    body: (
      <p>
        Questions about these Terms? Please{" "}
        <Link href="/contact" className="text-accent transition-colors hover:text-ink">
          get in touch
        </Link>
        . {APP_NAME} is based in Tampa, Florida, United States.
      </p>
    ),
  },
];

export default function TermsPage() {
  return (
    <>
      <SiteHeader />
      <main className="pt-28 pb-24">
        <section className="mx-auto max-w-3xl px-6 text-center">
          <p className="text-sm font-medium uppercase tracking-[0.2em] text-accent">
            Legal
          </p>
          <h1 className="font-display mt-4 text-4xl text-ink md:text-5xl">
            Terms of Service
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
