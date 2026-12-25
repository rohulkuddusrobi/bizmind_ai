import type { Metadata } from "next";

import { PageHero } from "@/components/shared/page-hero";
import { PricingPlans } from "@/features/marketing/components/pricing-plans";

export const metadata: Metadata = {
  title: "Pricing",
  description:
    "Simple, transparent plans for BizMind AI — from a free Starter plan for one shop to Business for owners running multiple stores.",
};

export default function PricingPage() {
  return (
    <>
      <PageHero
        eyebrow="Pricing"
        align="center"
        title="Plans that grow with your shop, not ahead of it."
        description="Start free with one business. Upgrade when you need more products, a team or multiple shops. Prices are in Bangladeshi taka (৳)."
      />

      <section className="bg-white">
        <div className="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
          <PricingPlans />
        </div>
      </section>
    </>
  );
}
