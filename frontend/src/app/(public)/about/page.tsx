import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Compass,
  Eye,
  HeartHandshake,
  Layers,
  ShieldCheck,
  Store,
} from "lucide-react";

import { PageHero } from "@/components/shared/page-hero";
import { Button } from "@/components/ui/button";
import { CtaBand } from "@/features/landing/components/faq-cta";

export const metadata: Metadata = {
  title: "About",
  description:
    "Why BizMind AI exists, what we believe about small-business software, and where the product stands today.",
};

const PRINCIPLES = [
  {
    icon: Eye,
    title: "Clarity over clutter",
    description:
      "A busy shop owner should understand the screen in five seconds. If a number does not help someone make a decision, it does not belong on the overview.",
  },
  {
    icon: Store,
    title: "Built for the counter, not the boardroom",
    description:
      "Our users check stock between customers and record sales on a phone. Every layout starts on a small screen and grows from there.",
  },
  {
    icon: ShieldCheck,
    title: "Honest about what is real",
    description:
      "Sample data is labelled as sample data. Preview features say they are previews. Trust is harder to rebuild than a dashboard.",
  },
  {
    icon: HeartHandshake,
    title: "Small teams deserve serious tools",
    description:
      "A three-person clothing shop has the same questions as a large retailer — just fewer people to answer them. Software should close that gap.",
  },
];

const TODAY = [
  {
    title: "Finished in this build",
    items: [
      "Marketing site, authentication screens and business dashboard shell",
      "Overview page with KPIs, charts, low-stock alerts and sample insights",
      "Two demo businesses with switchable roles to show multi-tenant behaviour",
      "Typed service layer with API and mock implementations for every module",
      "Specification, database design, API contract and data model documents",
    ],
  },
  {
    title: "Coming with the backend",
    items: [
      "Django REST API, PostgreSQL/Oracle persistence and real JWT sessions",
      "Product, sales, expense, inventory and import module screens",
      "Report generation and downloadable PDF/Excel exports",
      "LLM-powered assistant answering from your own business records",
      "Notifications, team invitations and account security flows",
    ],
  },
];

export default function AboutPage() {
  return (
    <>
      <PageHero
        eyebrow="About BizMind AI"
        title="We build calm tools for busy shopkeepers."
        description="BizMind AI started from a simple observation: most small product businesses already have the data they need to grow — it is just scattered across notebooks, spreadsheets and memory. We are building one place where it finally makes sense."
      />

      <section className="bg-white">
        <div className="mx-auto grid w-full max-w-7xl gap-12 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-16 lg:px-8 lg:py-24">
          <div>
            <span className="flex size-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
              <Compass className="size-6" aria-hidden="true" />
            </span>
            <h2 className="mt-5 font-heading text-3xl font-bold tracking-[-0.03em] text-slate-900 sm:text-4xl">
              Our mission
            </h2>
            <p className="mt-4 text-base leading-relaxed text-slate-600">
              Give every small product business the same clarity that large retailers buy with
              expensive software and consultants — without the complexity or the price tag.
            </p>
            <p className="mt-4 text-base leading-relaxed text-slate-600">
              That means bringing sales, expenses, stock and reports together, then layering a
              business assistant on top that explains what the numbers mean in plain language, in
              English or Bangla.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button asChild size="lg" className="h-11">
                <Link href="/dashboard">
                  Explore the live demo
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="h-11">
                <Link href="/contact">Talk to the team</Link>
              </Button>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-6 sm:p-8">
            <p className="text-xs font-semibold tracking-[0.16em] text-blue-700 uppercase">
              What we believe
            </p>
            <ul className="mt-6 space-y-6">
              {PRINCIPLES.map((principle) => (
                <li key={principle.title} className="flex gap-4">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-blue-600 shadow-card">
                    <principle.icon className="size-5" aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="font-heading text-base font-semibold text-slate-900">
                      {principle.title}
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed text-slate-600">
                      {principle.description}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="border-y border-slate-200/70 bg-slate-50/60">
        <div className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
          <div className="max-w-2xl">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-white text-blue-600 shadow-card">
              <Layers className="size-6" aria-hidden="true" />
            </span>
            <h2 className="mt-5 font-heading text-3xl font-bold tracking-[-0.03em] text-slate-900 sm:text-4xl">
              Where the product stands today
            </h2>
            <p className="mt-4 text-base leading-relaxed text-slate-600">
              We would rather show you an honest snapshot than a vague roadmap. This preview build
              covers the complete frontend foundation; the backend is the next milestone.
            </p>
          </div>

          <div className="mt-10 grid gap-5 lg:grid-cols-2">
            {TODAY.map((column, index) => (
              <div
                key={column.title}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card sm:p-7"
              >
                <div className="flex items-center gap-3">
                  <span
                    className={
                      index === 0
                        ? "rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700"
                        : "rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700"
                    }
                  >
                    {index === 0 ? "In this preview" : "Next milestone"}
                  </span>
                </div>
                <h3 className="mt-4 font-heading text-lg font-semibold text-slate-900">
                  {column.title}
                </h3>
                <ul className="mt-4 space-y-3">
                  {column.items.map((item) => (
                    <li key={item} className="flex gap-3 text-sm leading-relaxed text-slate-600">
                      <span
                        aria-hidden="true"
                        className={
                          index === 0
                            ? "mt-2 size-1.5 shrink-0 rounded-full bg-emerald-500"
                            : "mt-2 size-1.5 shrink-0 rounded-full bg-amber-400"
                        }
                      />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <p className="mt-6 max-w-3xl text-sm leading-relaxed text-slate-500">
            BizMind AI is currently a frontend preview using sample data. No accounts, payments or
            business records are stored on a server yet. See the{" "}
            <Link
              href="/features"
              className="font-medium text-primary underline-offset-4 hover:underline"
            >
              features page
            </Link>{" "}
            for a module-by-module view.
          </p>
        </div>
      </section>

      <CtaBand />
    </>
  );
}
