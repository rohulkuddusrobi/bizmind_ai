import Link from "next/link";
import { ArrowRight, CheckCircle2 } from "lucide-react";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";

const FAQS = [
  {
    question: "Is BizMind AI a real product I can use today?",
    answer:
      "This build is a production-quality frontend foundation. The interface, demo data and service layer are complete for the overview experience; live accounts, data storage and AI responses connect once the Django backend is in place. Every screen says clearly when it is showing sample data.",
  },
  {
    question: "Do I need to be good with spreadsheets to use it?",
    answer:
      "No. You can add products and record sales directly in the app. If your data already lives in Excel or CSV files, the Data Import module walks you through uploading, mapping columns and fixing validation issues before anything is saved.",
  },
  {
    question: "Can I manage more than one shop?",
    answer:
      "Yes. One account can belong to several businesses — for example, a clothing shop you own and a grocery store you manage. A switcher in the dashboard header moves you between them, and each business keeps its own data and team roles.",
  },
  {
    question: "How does the AI Business Assistant work?",
    answer:
      "The assistant is designed to answer questions from your own business records in English or Bangla. The current build provides the complete chat interface and API contract; the mock replies are clearly labelled samples and are not presented as real analysis.",
  },
  {
    question: "Who on my team can see business settings?",
    answer:
      "Owners have full access, including business settings and team roles. Managers, staff and viewers get a reduced interface suited to their work. These rules are enforced again on the server for every request — the frontend never acts as the security boundary.",
  },
  {
    question: "What currency and business types are supported?",
    answer:
      "The preview is set up for Bangladeshi taka (৳) and businesses such as clothing, grocery, electronics and general retail. The data model stores a currency per business so other regions can be supported later.",
  },
];

export function LandingFaq() {
  return (
    <section aria-labelledby="faq-heading" className="bg-slate-50/60">
      <div className="mx-auto grid w-full max-w-7xl gap-10 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-[minmax(0,0.75fr)_minmax(0,1.25fr)] lg:gap-16 lg:px-8 lg:py-24">
        <div>
          <p className="text-xs font-semibold tracking-[0.16em] text-blue-700 uppercase">FAQ</p>
          <h2
            id="faq-heading"
            className="mt-3 font-heading text-3xl font-bold tracking-[-0.03em] text-slate-900 sm:text-4xl"
          >
            Questions worth asking before you start
          </h2>
          <p className="mt-4 max-w-md text-base leading-relaxed text-slate-600">
            Still unsure about something? We would rather be straight with you than overpromise.
          </p>
          <Button asChild variant="outline" size="lg" className="mt-6">
            <Link href="/contact">
              Talk to the team
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </Button>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white px-5 shadow-card sm:px-7">
          <Accordion type="single" collapsible className="w-full">
            {FAQS.map((faq, index) => (
              <AccordionItem key={faq.question} value={`faq-${index}`} className="border-slate-100">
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
    </section>
  );
}

const CTA_POINTS = ["Free demo account", "Sample data included", "No backend setup needed"];

export function CtaBand() {
  return (
    <section aria-labelledby="cta-heading" className="bg-white">
      <div className="mx-auto w-full max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl bg-primary px-6 py-12 text-center shadow-[0_24px_60px_-24px_rgb(37_99_235_/_0.65)] sm:px-12 sm:py-16">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0">
            <div className="bg-dot-grid-inverse absolute inset-0 opacity-40" />
            <div className="absolute -top-24 -left-16 size-72 rounded-full bg-white/10 blur-2xl" />
            <div className="absolute -right-10 -bottom-28 size-80 rounded-full bg-sky-300/20 blur-2xl" />
          </div>

          <div className="relative mx-auto max-w-2xl">
            <h2
              id="cta-heading"
              className="font-heading text-3xl leading-[1.12] font-bold tracking-[-0.03em] text-white text-balance sm:text-4xl"
            >
              Your shop already has a story. Start reading it clearly.
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-blue-50">
              Open the live demo with sample businesses, or create an account and take the first
              step toward calmer decisions.
            </p>
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <Button
                asChild
                size="lg"
                className="h-12 bg-white px-6 text-base text-blue-700 shadow-none hover:bg-blue-50"
              >
                <Link href="/register">
                  Create free account
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </Button>
              <Button
                asChild
                variant="outline"
                size="lg"
                className="h-12 border-white/30 bg-transparent px-6 text-base text-white shadow-none hover:border-white/50 hover:bg-white/10 hover:text-white"
              >
                <Link href="/dashboard">Explore the demo</Link>
              </Button>
            </div>
            <ul className="mt-7 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-blue-50">
              {CTA_POINTS.map((point) => (
                <li key={point} className="flex items-center gap-1.5">
                  <CheckCircle2 className="size-4 text-sky-200" aria-hidden="true" />
                  {point}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
