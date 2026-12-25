import Link from "next/link";
import { ArrowRight, CheckCircle2, PlayCircle, Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";

import { DashboardPreview } from "./dashboard-preview";

const HERO_POINTS = [
  "Built for clothing, grocery, electronics & retail",
  "Excel / CSV import ready",
  "AI assistant interface in English & Bangla",
];

export function Hero() {
  return (
    <section className="relative overflow-hidden border-b border-slate-200/70 bg-white">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="bg-dot-grid absolute inset-x-0 top-0 h-[520px] opacity-50 [mask-image:linear-gradient(to_bottom,black,transparent)]" />
        <div className="absolute -top-40 right-[-10%] size-[560px] rounded-full bg-blue-100/70 blur-3xl" />
        <div className="absolute top-24 left-[-12%] size-[420px] rounded-full bg-sky-100/60 blur-3xl" />
      </div>

      <div className="relative mx-auto grid w-full max-w-7xl items-center gap-14 px-4 pt-14 pb-20 sm:px-6 sm:pt-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-10 lg:px-8 lg:pt-24 lg:pb-28 xl:gap-16">
        <div className="animate-slide-up">
          <span className="inline-flex items-center gap-2 rounded-full border border-blue-200/80 bg-blue-50/80 px-3.5 py-1.5 text-xs font-semibold text-blue-700">
            <Sparkles className="size-3.5" aria-hidden="true" />
            Business decision assistant for small shops
          </span>

          <h1 className="mt-6 max-w-[15ch] font-heading text-[2.5rem] leading-[1.06] font-bold tracking-[-0.035em] text-slate-900 text-balance sm:text-5xl lg:text-[3.4rem] xl:text-[3.75rem]">
            Know your numbers.{" "}
            <span className="relative inline-block text-primary">
              Grow with confidence.
              <svg
                aria-hidden="true"
                viewBox="0 0 300 12"
                preserveAspectRatio="none"
                className="absolute -bottom-1.5 left-0 h-2.5 w-full text-blue-200"
              >
                <path
                  d="M2 8.5c60-5 120-6 180-4s80 2 116-1"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="4"
                  strokeLinecap="round"
                />
              </svg>
            </span>
          </h1>

          <p className="mt-6 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
            BizMind AI brings your sales, expenses, inventory and reports into one calm workspace —
            then helps you understand what to do next. No spreadsheets stitched together, no
            guesswork.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Button asChild size="lg" className="h-12 px-6 text-base shadow-[0_8px_20px_-8px_rgb(37_99_235_/_0.6)]">
              <Link href="/register">
                Start free
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg" className="h-12 px-6 text-base">
              <Link href="/dashboard">
                <PlayCircle className="size-5 text-primary" aria-hidden="true" />
                Explore the live demo
              </Link>
            </Button>
          </div>

          <p className="mt-3.5 text-xs text-slate-500">
            No credit card required for the demo · Sample data included · Works on any screen
          </p>

          <ul className="mt-8 grid gap-2.5 text-sm text-slate-600 sm:grid-cols-1">
            {HERO_POINTS.map((point) => (
              <li key={point} className="flex items-center gap-2.5">
                <CheckCircle2 className="size-4.5 shrink-0 text-emerald-600" aria-hidden="true" />
                {point}
              </li>
            ))}
          </ul>
        </div>

        <div className="animate-fade-in pb-8 sm:pb-10 lg:pb-6">
          <DashboardPreview />
        </div>
      </div>
    </section>
  );
}
