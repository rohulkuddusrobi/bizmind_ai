import Link from "next/link";
import { ArrowRight, Bot, Info, Languages, MessageSquareText, ShieldCheck, Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";

const CAPABILITIES = [
  {
    icon: MessageSquareText,
    title: "Plain-language answers",
    description:
      "Ask about sales, profit, stock or expenses the way you would ask a trusted manager — no formulas or pivot tables.",
  },
  {
    icon: Languages,
    title: "English or Bangla",
    description:
      "The assistant interface is designed for both languages. Bangla responses will use a dedicated Bengali typeface.",
  },
  {
    icon: ShieldCheck,
    title: "Scoped to your business",
    description:
      "In production, every question is answered from your own business records only, with membership checked on the server.",
  },
];

const SAMPLE_QUESTIONS = [
  "Which products should I restock this week?",
  "How did sales compare with last month?",
  "Where is most of my money going?",
];

export function AssistantShowcase() {
  return (
    <section aria-labelledby="assistant-heading" className="relative overflow-hidden bg-[#0A1A38] text-white">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="bg-dot-grid-inverse absolute inset-0 opacity-60" />
        <div className="absolute -top-32 left-1/4 size-[480px] rounded-full bg-blue-600/25 blur-3xl" />
        <div className="absolute -right-24 bottom-0 size-[420px] rounded-full bg-sky-500/15 blur-3xl" />
      </div>

      <div className="relative mx-auto grid w-full max-w-7xl items-center gap-14 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-16 lg:px-8 lg:py-24">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-sky-300/25 bg-sky-400/10 px-3.5 py-1.5 text-xs font-semibold text-sky-200">
            <Sparkles className="size-3.5" aria-hidden="true" />
            AI Business Assistant
          </span>
          <h2
            id="assistant-heading"
            className="mt-6 max-w-xl font-heading text-3xl leading-[1.12] font-bold tracking-[-0.03em] text-white text-balance sm:text-4xl"
          >
            Ask your business a question. Get an answer you can use.
          </h2>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-300">
            The assistant turns your numbers into a short, readable explanation — what changed, why
            it matters and what to consider next. The chat interface is ready for the upcoming LLM
            service, and nothing here pretends to be live AI today.
          </p>

          <ul className="mt-9 space-y-6">
            {CAPABILITIES.map((item) => (
              <li key={item.title} className="flex gap-4">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.06] text-sky-300">
                  <item.icon className="size-5" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-[0.9375rem] font-semibold text-white">{item.title}</h3>
                  <p className="mt-1 max-w-lg text-sm leading-relaxed text-slate-300">
                    {item.description}
                  </p>
                </div>
              </li>
            ))}
          </ul>

          <div className="mt-9">
            <Button asChild size="lg" className="h-11 bg-white px-5 text-[#0A1A38] shadow-none hover:bg-slate-100">
              <Link href="/dashboard/assistant">
                Preview the assistant workspace
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </div>

        <div className="relative">
          <div className="overflow-hidden rounded-2xl border border-white/12 bg-white/[0.06] shadow-float backdrop-blur-sm">
            <div className="flex items-center justify-between gap-3 border-b border-white/10 px-5 py-3.5">
              <div className="flex items-center gap-2.5">
                <span className="flex size-8 items-center justify-center rounded-lg bg-sky-400/15 text-sky-300">
                  <Bot className="size-4.5" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-[0.8125rem] leading-tight font-semibold text-white">
                    Business Assistant
                  </p>
                  <p className="text-[0.6875rem] leading-tight text-slate-400">Nova Threads · sample</p>
                </div>
              </div>
              <span className="rounded-full border border-amber-300/25 bg-amber-400/10 px-2.5 py-1 text-[0.6875rem] font-semibold text-amber-200">
                Sample preview — not live AI
              </span>
            </div>

            <div className="space-y-4 px-5 py-5">
              <div className="flex justify-end">
                <p className="max-w-[85%] rounded-2xl rounded-br-md bg-blue-600 px-4 py-2.5 text-sm leading-relaxed text-white">
                  Which products should I restock this week?
                </p>
              </div>

              <div className="flex gap-2.5">
                <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg bg-sky-400/15 text-sky-300">
                  <Sparkles className="size-3.5" aria-hidden="true" />
                </span>
                <div className="max-w-[88%] rounded-2xl rounded-bl-md border border-white/10 bg-[#0F2448] px-4 py-3">
                  <p className="text-sm leading-relaxed text-slate-200">
                    Three items need attention this week.{" "}
                    <span className="font-semibold text-white">Oxford Formal Shirt</span> is already
                    at 0 units. <span className="font-semibold text-white">Canvas Tote Bag</span>{" "}
                    (3 left) and{" "}
                    <span className="font-semibold text-white">Embroidered Eid Panjabi</span> (6
                    left) are below their reorder levels.
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <span className="rounded-md bg-white/[0.06] px-2.5 py-1 text-[0.6875rem] text-slate-300">
                      Source: stock levels · sample data
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                {SAMPLE_QUESTIONS.map((question) => (
                  <span
                    key={question}
                    className="rounded-full border border-white/12 bg-white/[0.04] px-3 py-1.5 text-xs text-slate-300"
                  >
                    {question}
                  </span>
                ))}
              </div>
            </div>

            <div className="flex items-start gap-2.5 border-t border-white/10 bg-black/10 px-5 py-3.5">
              <Info className="mt-0.5 size-4 shrink-0 text-slate-400" aria-hidden="true" />
              <p className="text-xs leading-relaxed text-slate-400">
                This conversation is an illustration. Real answers will come from the backend LLM
                using your own business data.{" "}
                <span className="font-bengali text-slate-300">
                  বাংলা ইন্টারফেসও একইভাবে প্রস্তুত করা হবে।
                </span>
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
