import type { Metadata } from "next";

import { AudienceStrip } from "@/features/landing/components/audience-strip";
import { AssistantShowcase } from "@/features/landing/components/assistant-showcase";
import { CtaBand, LandingFaq } from "@/features/landing/components/faq-cta";
import { FeatureGrid, HowItWorks, MultiBusinessShowcase } from "@/features/landing/components/feature-showcase";
import { Hero } from "@/features/landing/components/hero";

export const metadata: Metadata = {
  title: "BizMind AI — Know your numbers. Grow with confidence.",
  description:
    "BizMind AI brings sales, expenses, inventory, reports and an AI business assistant into one calm workspace built for small product businesses.",
};

export default function LandingPage() {
  return (
    <>
      <Hero />
      <AudienceStrip />
      <FeatureGrid />
      <HowItWorks />
      <AssistantShowcase />
      <MultiBusinessShowcase />
      <LandingFaq />
      <CtaBand />
    </>
  );
}
