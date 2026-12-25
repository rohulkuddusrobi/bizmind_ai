"use client";

import Link from "next/link";
import { useState } from "react";
import { Check, Info, Minus, Sparkles } from "lucide-react";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type BillingCycle = "monthly" | "yearly";

interface Plan {
  id: string;
  name: string;
  tagline: string;
  monthly: number;
  yearly: number;
  cta: string;
  href: string;
  featured?: boolean;
  features: string[];
}

const PLANS: Plan[] = [
  {
    id: "starter",
    name: "Starter",
    tagline: "For a single shop getting its numbers in order.",
    monthly: 0,
    yearly: 0,
    cta: "Start free",
    href: "/register",
    features: [
      "1 business",
      "Up to 100 products",
      "Sales & expense tracking",
      "Inventory overview with low-stock alerts",
      "CSV import",
      "Community support",
    ],
  },
  {
    id: "growth",
    name: "Growth",
    tagline: "For shops ready to run day-to-day ops in one place.",
    monthly: 1490,
    yearly: 14900,
    cta: "Start with Growth",
    href: "/register",
    featured: true,
    features: [
      "Everything in Starter",
      "Up to 2,500 products",
      "3 team members with roles",
      "Excel & CSV import with validation",
      "All reports and PDF/Excel export",
      "AI Business Assistant (fair-use)",
      "Low-stock notifications",
    ],
  },
  {
    id: "business",
    name: "Business",
    tagline: "For owners running several shops with a bigger team.",
    monthly: 3490,
    yearly: 34900,
    cta: "Contact us",
    href: "/contact",
    features: [
      "Everything in Growth",
      "Unlimited products",
      "Multiple businesses under one login",
      "Up to 15 team members",
      "Monthly comparison & product performance reports",
      "Priority email support",
    ],
  },
];

const COMPARISON_ROWS: { label: string; values: (string | boolean)[] }[] = [
  { label: "Businesses", values: ["1", "1", "Unlimited"] },
  { label: "Products", values: ["100", "2,500", "Unlimited"] },
  { label: "Team members", values: ["1 (owner)", "3", "15"] },
  { label: "Overview dashboard", values: [true, true, true] },
  { label: "Sales & expenses", values: [true, true, true] },
  { label: "Excel / CSV import", values: ["CSV only", true, true] },
  { label: "Inventory & low-stock alerts", values: [true, true, true] },
  { label: "Reports & export", values: [false, true, true] },
  { label: "AI Business Assistant", values: [false, "Fair use", true] },
  { label: "Priority support", values: [false, false, true] },
];

const PRICING_FAQS = [
  {
    question: "Is billing active in this preview?",
    answer:
      "No. These plans are indicative examples for the frontend build. No payment provider is connected, no card is requested and nothing is charged. Pricing will be confirmed before launch.",
  },
  {
    question: "What counts as a business?",
    answer:
      "Each shop or store you run is one business, with its own products, sales, expenses, team and settings. If you own two shops, the Business plan lets you switch between them from one login.",
  },
  {
    question: "Can I change plan later?",
    answer:
      "The planned billing flow lets owners upgrade or downgrade at any time, with changes applied from the next billing cycle. The exact proration rules will be finalised with the backend billing integration.",
  },
  {
    question: "What happens after the free preview?",
    answer:
      "The Starter plan stays free for one business and up to 100 products. The Growth and Business plans are intended for shops that need more products, team roles, reports and multi-business access.",
  },
];

function formatTaka(amount: number): string {
  return `৳${new Intl.NumberFormat("en-IN").format(amount)}`;
}

export function PricingPlans() {
  const [cycle, setCycle] = useState<BillingCycle>("monthly");

  return (
    <div>
      {/* Billing toggle */}
      <div className="flex flex-col items-center gap-3">
        <div
          role="group"
          aria-label="Billing cycle"
          className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-50 p-1 shadow-card"
        >
          {(["monthly", "yearly"] as const).map((option) => {
            const active = cycle === option;
            return (
              <button
                key={option}
                type="button"
                aria-pressed={active}
                onClick={() => setCycle(option)}
                className={cn(
                  "rounded-lg px-5 py-2 text-sm font-semibold transition-all duration-200 focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none",
                  active ? "bg-white text-slate-900 shadow-card" : "text-slate-500 hover:text-slate-800",
                )}
              >
                {option === "monthly" ? "Monthly" : "Yearly"}
                {option === "yearly" && (
                  <span className="ml-2 rounded-full bg-emerald-50 px-2 py-0.5 text-[0.6875rem] font-semibold text-emerald-700">
                    Save 2 months
                  </span>
                )}
              </button>
            );
          })}
        </div>
        <p className="text-xs text-slate-500">
          {cycle === "monthly"
            ? "Billed monthly in BDT. Cancel anytime once billing is live."
            : "Yearly billing is shown as the total for 12 months."}
        </p>
      </div>

      {/* Plan cards */}
      <div className="mt-10 grid items-stretch gap-5 lg:grid-cols-3">
        {PLANS.map((plan) => {
          const price = cycle === "monthly" ? plan.monthly : plan.yearly;
          const perMonthEquivalent =
            cycle === "yearly" && plan.yearly > 0 ? Math.round(plan.yearly / 12) : null;

          return (
            <article
              key={plan.id}
              className={cn(
                "relative flex flex-col rounded-2xl border bg-white p-6 shadow-card sm:p-7",
                plan.featured
                  ? "border-blue-300 shadow-[0_20px_50px_-24px_rgb(37_99_235_/_0.45)] lg:-my-2 lg:py-9"
                  : "border-slate-200",
              )}
            >
              {plan.featured && (
                <span className="absolute -top-3.5 left-1/2 inline-flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-primary px-3 py-1 text-[0.6875rem] font-semibold whitespace-nowrap text-white shadow-sm">
                  <Sparkles className="size-3" aria-hidden="true" />
                  Most popular
                </span>
              )}

              <h3 className="font-heading text-xl font-bold tracking-[-0.02em] text-slate-900">
                {plan.name}
              </h3>
              <p className="mt-1.5 min-h-[2.5rem] text-sm leading-relaxed text-slate-600">
                {plan.tagline}
              </p>

              <div className="mt-6 border-b border-slate-100 pb-6">
                <div className="flex items-end gap-1.5">
                  <span className="font-heading text-4xl font-bold tracking-[-0.03em] text-slate-900">
                    {formatTaka(price)}
                  </span>
                  <span className="pb-1 text-sm text-slate-500">
                    {price === 0 ? "forever" : cycle === "monthly" ? "/ month" : "/ year"}
                  </span>
                </div>
                <p className="mt-1.5 h-5 text-xs text-slate-500">
                  {price === 0
                    ? "Free plan · one business"
                    : perMonthEquivalent
                      ? `≈ ${formatTaka(perMonthEquivalent)} per month, billed yearly`
                      : "Billed monthly · per business"}
                </p>
              </div>

              <ul className="mt-6 flex-1 space-y-3">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex gap-2.5 text-sm leading-relaxed text-slate-700">
                    <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
                      <Check className="size-3" aria-hidden="true" />
                    </span>
                    {feature}
                  </li>
                ))}
              </ul>

              <Button
                asChild
                size="lg"
                variant={plan.featured ? "default" : "outline"}
                className="mt-8 h-11 w-full"
              >
                <Link href={plan.href}>{plan.cta}</Link>
              </Button>
            </article>
          );
        })}
      </div>

      <div className="mt-8 flex items-start justify-center gap-2.5 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-sm text-amber-900">
        <Info className="mt-0.5 size-4 shrink-0 text-amber-700" aria-hidden="true" />
        <p className="max-w-2xl">
          <span className="font-semibold">Preview pricing:</span> these figures are indicative
          examples for this frontend build. Billing is not connected and no payment is collected.
        </p>
      </div>

      {/* Comparison table */}
      <div className="mt-16">
        <h2 className="text-center font-heading text-2xl font-bold tracking-[-0.025em] text-slate-900 sm:text-3xl">
          Compare plans side by side
        </h2>
        <div className="relative mt-6 overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-card">
          <table className="w-full min-w-[620px] text-left text-sm">
            <caption className="sr-only">Feature comparison across Starter, Growth and Business plans</caption>
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80">
                <th scope="col" className="px-5 py-4 text-xs font-semibold tracking-wide text-slate-500 uppercase">
                  Feature
                </th>
                {PLANS.map((plan) => (
                  <th
                    key={plan.id}
                    scope="col"
                    className={cn(
                      "px-5 py-4 text-center font-heading text-sm font-semibold",
                      plan.featured ? "text-primary" : "text-slate-900",
                    )}
                  >
                    {plan.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {COMPARISON_ROWS.map((row) => (
                <tr key={row.label}>
                  <th scope="row" className="px-5 py-3.5 font-medium text-slate-700">
                    {row.label}
                  </th>
                  {row.values.map((value, index) => (
                    <td
                      key={index}
                      className={cn(
                        "px-5 py-3.5 text-center",
                        index === 1 ? "bg-blue-50/30" : undefined,
                      )}
                    >
                      {typeof value === "boolean" ? (
                        value ? (
                          <>
                            <Check className="mx-auto size-4 text-emerald-600" aria-hidden="true" />
                            <span className="sr-only">Included</span>
                          </>
                        ) : (
                          <>
                            <Minus className="mx-auto size-4 text-slate-300" aria-hidden="true" />
                            <span className="sr-only">Not included</span>
                          </>
                        )
                      ) : (
                        <span className="font-medium text-slate-800">{value}</span>
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pricing FAQ */}
      <div className="mx-auto mt-16 max-w-3xl">
        <h2 className="text-center font-heading text-2xl font-bold tracking-[-0.025em] text-slate-900 sm:text-3xl">
          Pricing questions
        </h2>
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white px-5 shadow-card sm:px-7">
          <Accordion type="single" collapsible>
            {PRICING_FAQS.map((faq, index) => (
              <AccordionItem key={faq.question} value={`pricing-faq-${index}`} className="border-slate-100">
                <AccordionTrigger className="py-5 text-left font-heading text-base font-semibold text-slate-900 hover:no-underline">
                  {faq.question}
                </AccordionTrigger>
                <AccordionContent className="pb-5 text-sm leading-relaxed text-slate-600">
                  {faq.answer}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </div>
    </div>
  );
}
