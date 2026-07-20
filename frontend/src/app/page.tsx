import { preload } from "react-dom";
import { SiteHeader } from "@/components/marketing/site-header";
import { Hero } from "@/components/marketing/hero";
import { Philosophy } from "@/components/marketing/philosophy";
import { HowItWorks } from "@/components/marketing/how-it-works";
import { ThemedEventsPreview } from "@/components/marketing/themed-events-preview";
import { TrustBand } from "@/components/marketing/trust-band";
import { MembershipTeaser } from "@/components/marketing/membership-teaser";
import { SiteFooter } from "@/components/marketing/site-footer";

export default function HomePage() {
  // Start fetching the hero clip as early as possible (emitted into <head>),
  // so it is playable by the time the Hero video element mounts.
  preload("/media/hero-loop.mp4", {
    as: "video",
    type: "video/mp4",
    fetchPriority: "high",
  });

  return (
    <>
      <SiteHeader />
      <main>
        <Hero />
        <Philosophy />
        <HowItWorks />
        <ThemedEventsPreview />
        <TrustBand />
        <MembershipTeaser />
      </main>
      <SiteFooter />
    </>
  );
}
