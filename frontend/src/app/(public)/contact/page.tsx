import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Clock, Mail, MapPin, MessageSquareText } from "lucide-react";

import { PageHero } from "@/components/shared/page-hero";
import { siteConfig } from "@/config/site";
import { ContactForm } from "@/features/marketing/components/contact-form";

export const metadata: Metadata = {
  title: "Contact",
  description:
    "Questions about BizMind AI, pricing or getting your shop's data ready? Send the team a message or email us directly.",
};

const CONTACT_CARDS = [
  {
    icon: Mail,
    title: "Email us",
    body: siteConfig.supportEmail,
    hint: "Best for detailed questions",
    href: `mailto:${siteConfig.supportEmail}`,
    linkLabel: "Write an email",
  },
  {
    icon: MapPin,
    title: "Where we are",
    body: siteConfig.location,
    hint: "Supporting shops across Bangladesh",
  },
  {
    icon: Clock,
    title: "Response time",
    body: "Within 1 business day",
    hint: "Sunday to Thursday, 10am – 6pm (BST)",
  },
];

const HELPFUL_LINKS = [
  { label: "Browse all features", href: "/features" },
  { label: "See indicative pricing", href: "/pricing" },
  { label: "Read common questions", href: "/#faq-heading" },
];

export default function ContactPage() {
  return (
    <>
      <PageHero
        eyebrow="Contact"
        title="Let's talk about your shop."
        description="Whether you want to understand how BizMind AI fits your business or you spotted something in the preview, we would love to hear from you."
      />

      <section className="bg-white">
        <div className="mx-auto grid w-full max-w-7xl gap-10 px-4 py-14 sm:px-6 sm:py-16 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-14 lg:px-8 lg:py-20">
          <div>
            <h2 className="font-heading text-2xl font-bold tracking-[-0.025em] text-slate-900">
              Other ways to reach us
            </h2>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-600">
              Prefer email? Write to us directly. We read every message.
            </p>

            <ul className="mt-6 space-y-4">
              {CONTACT_CARDS.map((card) => (
                <li
                  key={card.title}
                  className="flex gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-card"
                >
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                    <card.icon className="size-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                      {card.title}
                    </h3>
                    <p className="mt-1 text-sm font-semibold break-words text-slate-900">
                      {card.href ? (
                        <a
                          href={card.href}
                          className="rounded-sm underline-offset-4 hover:text-primary hover:underline focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none"
                        >
                          {card.body}
                        </a>
                      ) : (
                        card.body
                      )}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">{card.hint}</p>
                  </div>
                </li>
              ))}
            </ul>

            <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50/70 p-5">
              <h3 className="flex items-center gap-2 font-heading text-sm font-semibold text-slate-900">
                <MessageSquareText className="size-4 text-blue-600" aria-hidden="true" />
                Looking for a quick answer?
              </h3>
              <ul className="mt-3 space-y-2">
                {HELPFUL_LINKS.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="group inline-flex items-center gap-1.5 rounded-sm text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none"
                    >
                      {link.label}
                      <ArrowRight
                        className="size-3.5 transition-transform group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div>
            <ContactForm />
          </div>
        </div>
      </section>
    </>
  );
}
