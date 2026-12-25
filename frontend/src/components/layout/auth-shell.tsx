import Link from "next/link";
import { ArrowLeft, CheckCircle2, ShieldCheck } from "lucide-react";

import { Brand } from "@/components/shared/brand";

const ASIDE_POINTS = [
  {
    title: "One workspace, every moving part",
    description: "Sales, expenses, inventory and reports stay in step as your shop grows.",
  },
  {
    title: "Built for real shop workflows",
    description: "Import Excel or CSV files, switch between businesses and give staff the access they need.",
  },
  {
    title: "Answers in English or Bangla",
    description: "The assistant interface is ready for the upcoming LLM service, with a clear preview today.",
  },
];

/**
 * Split-screen shell for authentication pages. The right panel is decorative
 * and hidden on small screens; the form column stays focused and accessible.
 */
export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen bg-white lg:grid-cols-[minmax(0,1fr)_minmax(430px,44%)]">
      <div className="flex min-h-screen flex-col px-5 py-6 sm:px-8 lg:px-12">
        <header className="flex items-center justify-between gap-4">
          <Brand />
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm font-medium text-slate-600 transition-colors hover:text-primary focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Back to website
          </Link>
        </header>

        <main className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-[430px]">{children}</div>
        </main>

        <footer className="flex flex-col gap-1 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 BizMind AI. All rights reserved.</p>
          <p>Preview workspace · secure auth arrives with the backend</p>
        </footer>
      </div>

      <aside className="relative hidden overflow-hidden bg-[#0A1A38] px-12 py-14 text-white lg:flex lg:flex-col lg:justify-between xl:px-16">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div className="bg-dot-grid-inverse absolute inset-0 opacity-70" />
          <div className="absolute -top-24 -right-20 size-96 rounded-full bg-blue-500/25 blur-3xl" />
          <div className="absolute -bottom-28 -left-16 size-96 rounded-full bg-sky-400/15 blur-3xl" />
        </div>

        <div className="relative">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-blue-100">
            <ShieldCheck className="size-3.5 text-sky-300" aria-hidden="true" />
            Preview workspace
          </span>
          <h2 className="mt-8 max-w-md font-heading text-3xl leading-[1.15] font-bold tracking-[-0.03em] text-white xl:text-4xl">
            One calm workspace for every part of your shop.
          </h2>
          <p className="mt-4 max-w-md text-[0.9375rem] leading-relaxed text-slate-300">
            Fewer spreadsheets, fewer surprises. BizMind AI keeps your numbers together so you can
            focus on the next right decision.
          </p>
        </div>

        <ul className="relative my-10 space-y-6">
          {ASIDE_POINTS.map((point) => (
            <li key={point.title} className="flex gap-3.5">
              <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-sky-300" aria-hidden="true" />
              <div>
                <p className="text-sm font-semibold text-white">{point.title}</p>
                <p className="mt-1 max-w-md text-sm leading-relaxed text-slate-300">
                  {point.description}
                </p>
              </div>
            </li>
          ))}
        </ul>

        <div className="relative rounded-2xl border border-white/10 bg-white/[0.06] p-5 backdrop-blur-sm">
          <p className="text-xs leading-relaxed text-slate-300">
            <span className="font-semibold text-white">About this preview:</span> the interface
            uses sample data and demo sign-in credentials. Live authentication, data storage and
            AI services connect through the Django REST API.
          </p>
        </div>
      </aside>
    </div>
  );
}
