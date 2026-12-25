import Link from "next/link";
import { Mail, MapPin } from "lucide-react";

import { Brand } from "@/components/shared/brand";
import { FOOTER_LINKS, siteConfig } from "@/config/site";

export function SiteFooter() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-[1.4fr_2fr]">
          <div className="max-w-sm">
            <Brand />
            <p className="mt-4 text-sm leading-relaxed text-slate-600">
              {siteConfig.tagline}. One calm workspace for sales, expenses, stock and clearer
              decisions.
            </p>
            <div className="mt-5 space-y-2 text-sm text-slate-600">
              <p className="flex items-center gap-2">
                <Mail className="size-4 text-slate-400" aria-hidden="true" />
                <a
                  href={`mailto:${siteConfig.supportEmail}`}
                  className="rounded-sm underline-offset-4 transition-colors hover:text-primary hover:underline focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none"
                >
                  {siteConfig.supportEmail}
                </a>
              </p>
              <p className="flex items-center gap-2">
                <MapPin className="size-4 text-slate-400" aria-hidden="true" />
                {siteConfig.location}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
            {FOOTER_LINKS.map((group) => (
              <div key={group.title}>
                <h2 className="text-xs font-semibold tracking-[0.14em] text-slate-500 uppercase">
                  {group.title}
                </h2>
                <ul className="mt-4 space-y-2.5">
                  {group.links.map((link) => (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        className="rounded-sm text-sm text-slate-600 underline-offset-4 transition-colors hover:text-primary hover:underline focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-slate-200 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {siteConfig.year} {siteConfig.name}. All rights reserved.
          </p>
          <p className="flex items-center gap-2">
            <span className="inline-flex size-1.5 rounded-full bg-amber-500" aria-hidden="true" />
            Preview build · demo data · backend services not connected yet
          </p>
        </div>
      </div>
    </footer>
  );
}
