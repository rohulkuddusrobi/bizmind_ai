import Link from "next/link";
import { ArrowLeft, Info } from "lucide-react";

import { PageHero } from "@/components/shared/page-hero";

export interface LegalSection {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
}

interface LegalDocumentProps {
  eyebrow: string;
  title: string;
  intro: string;
  lastUpdated: string;
  sections: LegalSection[];
}

/** Shared layout for public legal pages (Terms, Privacy). */
export function LegalDocument({ eyebrow, title, intro, lastUpdated, sections }: LegalDocumentProps) {
  return (
    <>
      <PageHero eyebrow={eyebrow} title={title} description={intro} />

      <section className="bg-white">
        <div className="mx-auto w-full max-w-3xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3.5 text-[0.8125rem] leading-relaxed text-amber-950">
            <Info className="mt-0.5 size-4 shrink-0 text-amber-700" aria-hidden="true" />
            <p>
              <span className="font-semibold">Preview notice:</span> BizMind AI is currently a
              frontend preview with no backend, billing or live AI connected. This document
              describes how the service is intended to work and will be reviewed and finalised
              before launch.
            </p>
          </div>

          <p className="mt-6 text-xs font-medium tracking-wide text-slate-500 uppercase">
            Last updated: {lastUpdated}
          </p>

          <div className="mt-8 space-y-10">
            {sections.map((section, index) => (
              <section key={section.heading} aria-labelledby={`legal-section-${index}`}>
                <h2
                  id={`legal-section-${index}`}
                  className="font-heading text-lg font-bold tracking-[-0.015em] text-slate-900 sm:text-xl"
                >
                  {index + 1}. {section.heading}
                </h2>
                <div className="mt-3 space-y-3 text-sm leading-relaxed text-slate-600 sm:text-[0.9375rem]">
                  {section.paragraphs.map((paragraph) => (
                    <p key={paragraph.slice(0, 40)}>{paragraph}</p>
                  ))}
                  {section.bullets && (
                    <ul className="list-disc space-y-1.5 pl-5 marker:text-slate-400">
                      {section.bullets.map((bullet) => (
                        <li key={bullet}>{bullet}</li>
                      ))}
                    </ul>
                  )}
                </div>
              </section>
            ))}
          </div>

          <div className="mt-12 flex flex-col gap-3 border-t border-slate-200 pt-6 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-slate-600">
              Questions about this document? Email{" "}
              <a
                href="mailto:support@bizmind.ai"
                className="rounded-sm font-semibold text-primary underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none"
              >
                support@bizmind.ai
              </a>
              .
            </p>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-sm text-sm font-semibold text-primary underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none"
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              Back to home
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
