import {
  ArrowRight,
  Bell,
  ChartNoAxesCombined,
  FileSpreadsheet,
  LayoutDashboard,
  Package,
  ReceiptText,
  ShoppingCart,
  Sparkles,
} from "lucide-react";
import Link from "next/link";

const FEATURES = [
  {
    icon: LayoutDashboard,
    title: "One dashboard that tells the story",
    description:
      "Revenue, profit, expenses, orders and stock health at a glance, with date ranges and clear comparisons.",
    href: "/dashboard",
    linkLabel: "See the dashboard",
  },
  {
    icon: ShoppingCart,
    title: "Sales that stay organised",
    description:
      "Record a sale in seconds, keep customer and payment details together, and issue a clean invoice.",
    href: "/features#sales",
  },
  {
    icon: ReceiptText,
    title: "Expenses without the shoebox",
    description:
      "Capture rent, salaries, transport and packaging by category so profit is never a guess.",
    href: "/features#expenses",
  },
  {
    icon: Package,
    title: "Inventory that warns you early",
    description:
      "Set a reorder level per product and get notified before a bestseller reaches zero.",
    href: "/features#inventory",
  },
  {
    icon: FileSpreadsheet,
    title: "Bring your Excel data with you",
    description:
      "Upload a CSV or Excel file, map your columns, review validation issues and import with confidence.",
    href: "/features#import",
  },
  {
    icon: ChartNoAxesCombined,
    title: "Reports you can act on",
    description:
      "Sales, profit & loss, product performance, inventory and monthly comparisons — ready to export.",
    href: "/features#reports",
  },
];

export function FeatureGrid() {
  return (
    <section aria-labelledby="features-heading" className="bg-white">
      <div className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold tracking-[0.16em] text-blue-700 uppercase">
            Everything in one place
          </p>
          <h2
            id="features-heading"
            className="mt-3 font-heading text-3xl font-bold tracking-[-0.03em] text-slate-900 text-balance sm:text-4xl"
          >
            Run the day-to-day. Understand the bigger picture.
          </h2>
          <p className="mt-4 text-base leading-relaxed text-slate-600">
            Every module is designed to answer a question a shop owner actually asks — and to work
            well on the phone behind the counter.
          </p>
        </div>

        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature) => (
            <article
              key={feature.title}
              className="group flex flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-card transition-[box-shadow,border-color,transform] duration-200 hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-lg"
            >
              <span className="flex size-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600 transition-colors duration-200 group-hover:bg-blue-600 group-hover:text-white">
                <feature.icon className="size-5" aria-hidden="true" />
              </span>
              <h3 className="mt-5 font-heading text-lg font-semibold tracking-[-0.015em] text-slate-900">
                {feature.title}
              </h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-600">
                {feature.description}
              </p>
              {feature.href.startsWith("/dashboard") && (
                <Link
                  href={feature.href}
                  className="mt-4 inline-flex w-fit items-center gap-1.5 rounded-md text-sm font-semibold text-primary underline-offset-4 transition-colors hover:text-blue-700 hover:underline focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none"
                >
                  {feature.linkLabel}
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              )}
            </article>
          ))}
        </div>

        <div className="mt-10 flex justify-center">
          <Link
            href="/features"
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 shadow-card transition-colors hover:border-blue-200 hover:text-primary focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none"
          >
            Explore all features
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}

const STEPS = [
  {
    number: "01",
    title: "Bring your business data",
    description:
      "Add products manually or import an Excel/CSV sheet. Set reorder levels and starting stock as you go.",
  },
  {
    number: "02",
    title: "See the full picture",
    description:
      "Record sales and expenses day to day. The overview updates with revenue, profit, trends and low-stock alerts.",
  },
  {
    number: "03",
    title: "Ask, understand, act",
    description:
      "Open the AI Business Assistant for a plain-language explanation, or pull a report to share with your team.",
  },
];

export function HowItWorks() {
  return (
    <section aria-labelledby="how-heading" className="border-y border-slate-200/70 bg-slate-50/60">
      <div className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
        <div className="grid gap-12 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.4fr)] lg:gap-16">
          <div>
            <p className="text-xs font-semibold tracking-[0.16em] text-blue-700 uppercase">
              From messy to manageable
            </p>
            <h2
              id="how-heading"
              className="mt-3 font-heading text-3xl font-bold tracking-[-0.03em] text-slate-900 sm:text-4xl"
            >
              Three steps to a clearer shop
            </h2>
            <p className="mt-4 max-w-md text-base leading-relaxed text-slate-600">
              You do not need clean books or a data team to start. Bring what you already have and
              build from there.
            </p>
            <div className="mt-8 inline-flex items-center gap-2 rounded-xl border border-blue-100 bg-blue-50/70 px-4 py-3 text-sm text-blue-900">
              <Sparkles className="size-4 shrink-0 text-blue-600" aria-hidden="true" />
              <span>Most owners record their first sale within five minutes.</span>
            </div>
          </div>

          <ol className="relative space-y-4">
            {STEPS.map((step) => (
              <li
                key={step.number}
                className="flex gap-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-card sm:p-6"
              >
                <span
                  className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-slate-900 font-heading text-sm font-bold text-white"
                  aria-hidden="true"
                >
                  {step.number}
                </span>
                <div>
                  <h3 className="font-heading text-lg font-semibold tracking-[-0.015em] text-slate-900">
                    {step.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                    {step.description}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

const ROLE_ROWS = [
  { role: "Owner", access: "Everything, including business settings and team roles" },
  { role: "Manager", access: "Products, sales, expenses, imports and reports" },
  { role: "Staff", access: "Day-to-day sales and stock movements" },
  { role: "Viewer", access: "Read-only dashboards and reports" },
];

export function MultiBusinessShowcase() {
  return (
    <section aria-labelledby="multi-business-heading" className="bg-white">
      <div className="mx-auto grid w-full max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-2 lg:gap-16 lg:px-8 lg:py-24">
        <div>
          <p className="text-xs font-semibold tracking-[0.16em] text-blue-700 uppercase">
            Multi-business, multi-role
          </p>
          <h2
            id="multi-business-heading"
            className="mt-3 font-heading text-3xl font-bold tracking-[-0.03em] text-slate-900 text-balance sm:text-4xl"
          >
            One login. Every business. The right access for each person.
          </h2>
          <p className="mt-4 max-w-lg text-base leading-relaxed text-slate-600">
            Run more than one shop? Switch between them from the header without signing out. Each
            business keeps its own products, sales, staff and settings completely separate.
          </p>

          <div className="mt-8 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">What each business role can do</caption>
              <thead className="bg-slate-50 text-xs tracking-wide text-slate-500 uppercase">
                <tr>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Role
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Typical access
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {ROLE_ROWS.map((row) => (
                  <tr key={row.role}>
                    <th scope="row" className="px-4 py-3 font-semibold whitespace-nowrap text-slate-900">
                      {row.role}
                    </th>
                    <td className="px-4 py-3 text-slate-600">{row.access}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-xs text-slate-500">
            Role-based menus are a convenience. Real authorization is always enforced by the backend.
          </p>
        </div>

        <div className="relative">
          <div aria-hidden="true" className="absolute inset-6 -z-0 rounded-[2rem] bg-gradient-to-br from-blue-50 via-sky-50 to-white" />
          <div className="relative mx-auto max-w-md space-y-4 p-4 sm:p-8">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-float">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                  Switch business
                </p>
                <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[0.6875rem] font-medium text-slate-600">
                  Nusrat Jahan
                </span>
              </div>
              <div className="mt-3 space-y-2">
                <div className="flex items-center justify-between rounded-xl border border-blue-200 bg-blue-50/60 px-4 py-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">Nova Threads</p>
                    <p className="text-xs text-slate-500">Clothing & fashion · BDT</p>
                  </div>
                  <span className="rounded-full bg-blue-600 px-2.5 py-1 text-[0.6875rem] font-semibold text-white">
                    Owner
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-xl border border-slate-200 px-4 py-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">Green Basket Grocery</p>
                    <p className="text-xs text-slate-500">Grocery & daily needs · BDT</p>
                  </div>
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[0.6875rem] font-semibold text-slate-600">
                    Manager
                  </span>
                </div>
              </div>
              <div className="mt-4 flex items-start gap-2 rounded-xl bg-slate-50 px-4 py-3 text-xs leading-relaxed text-slate-600">
                <Bell className="mt-0.5 size-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                Business Settings is hidden for managers — owner-only by design.
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
