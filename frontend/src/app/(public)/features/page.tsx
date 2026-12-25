import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import {
  ArrowRight,
  Bell,
  Building2,
  ChartNoAxesCombined,
  Check,
  FileSpreadsheet,
  LayoutDashboard,
  Package,
  ReceiptText,
  Settings,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  Tags,
  UserRound,
  Users,
} from "lucide-react";

import { PageHero } from "@/components/shared/page-hero";
import { Button } from "@/components/ui/button";
import { CtaBand } from "@/features/landing/components/faq-cta";

export const metadata: Metadata = {
  title: "Features",
  description:
    "Explore every BizMind AI module: dashboard overview, sales, expenses, inventory, data import, reports, the AI Business Assistant and multi-business controls.",
};

const JUMP_LINKS = [
  { href: "#overview", label: "Overview" },
  { href: "#sales", label: "Sales & expenses" },
  { href: "#inventory", label: "Inventory" },
  { href: "#import", label: "Data import" },
  { href: "#intelligence", label: "Reports & assistant" },
];

interface DeepDiveProps {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  bullets: string[];
  icon: typeof LayoutDashboard;
  reverse?: boolean;
  visual: ReactNode;
  visualLabel: string;
}

function DeepDive({
  id,
  eyebrow,
  title,
  description,
  bullets,
  icon: Icon,
  reverse = false,
  visual,
  visualLabel,
}: DeepDiveProps) {
  return (
    <section id={id} className="scroll-mt-24 border-b border-slate-200/70 bg-white last:border-b-0">
      <div className="mx-auto grid w-full max-w-7xl items-center gap-10 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-2 lg:gap-16 lg:px-8 lg:py-24">
        <div className={reverse ? "lg:order-2" : undefined}>
          <span className="flex size-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
            <Icon className="size-6" aria-hidden="true" />
          </span>
          <p className="mt-5 text-xs font-semibold tracking-[0.16em] text-blue-700 uppercase">{eyebrow}</p>
          <h2 className="mt-3 font-heading text-[1.75rem] leading-[1.15] font-bold tracking-[-0.03em] text-slate-900 text-balance sm:text-[2.125rem]">
            {title}
          </h2>
          <p className="mt-4 text-base leading-relaxed text-slate-600">{description}</p>
          <ul className="mt-6 space-y-3">
            {bullets.map((bullet) => (
              <li key={bullet} className="flex gap-3 text-sm leading-relaxed text-slate-700">
                <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
                  <Check className="size-3" aria-hidden="true" />
                </span>
                {bullet}
              </li>
            ))}
          </ul>
        </div>

        <div className={reverse ? "lg:order-1" : undefined}>
          <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 shadow-card sm:p-6">
            <div className="mb-4 flex items-center justify-between">
              <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">{visualLabel}</p>
              <span className="rounded-md bg-amber-50 px-2 py-0.5 text-[0.625rem] font-semibold tracking-wide text-amber-700 uppercase">
                Sample data
              </span>
            </div>
            {visual}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ----------------------------- Sample visuals --------------------------- */

function OverviewVisual() {
  const bars = [42, 58, 50, 68, 62, 80, 74, 92];
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: "Revenue", value: "৳4.42L", tone: "text-slate-900" },
          { label: "Net profit", value: "৳1.72L", tone: "text-emerald-700" },
          { label: "Expenses", value: "৳2.70L", tone: "text-amber-700" },
        ].map((kpi) => (
          <div key={kpi.label} className="rounded-xl border border-slate-200 bg-white p-3">
            <p className="text-[0.6875rem] text-slate-500">{kpi.label}</p>
            <p className={`mt-1 font-heading text-base font-bold sm:text-lg ${kpi.tone}`}>{kpi.value}</p>
          </div>
        ))}
      </div>
      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex items-center justify-between">
          <p className="text-xs font-semibold text-slate-700">Sales trend</p>
          <span className="text-[0.6875rem] text-slate-500">Last 14 days</span>
        </div>
        <div className="mt-4 flex h-28 items-end gap-2" aria-hidden="true">
          {bars.map((height, index) => (
            <div
              key={index}
              className="flex-1 rounded-t-md bg-blue-500/80 last:bg-blue-600"
              style={{ height: `${height}%` }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

const SAMPLE_TRANSACTIONS = [
  { invoice: "NT-20261226-1284", method: "Cash", amount: "৳2,150", status: "Completed" },
  { invoice: "NT-20261226-1281", method: "Mobile banking", amount: "৳3,290", status: "Completed" },
  { invoice: "NT-20261225-1278", method: "Card", amount: "৳1,590", status: "Pending" },
];

function SalesVisual() {
  return (
    <div className="space-y-3">
      {SAMPLE_TRANSACTIONS.map((row) => (
        <div
          key={row.invoice}
          className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3"
        >
          <div className="min-w-0">
            <p className="truncate font-mono text-xs font-medium text-slate-800">{row.invoice}</p>
            <p className="mt-0.5 text-[0.6875rem] text-slate-500">{row.method}</p>
          </div>
          <div className="text-right">
            <p className="font-heading text-sm font-bold text-slate-900">{row.amount}</p>
            <p
              className={
                row.status === "Completed"
                  ? "text-[0.6875rem] font-medium text-emerald-700"
                  : "text-[0.6875rem] font-medium text-amber-700"
              }
            >
              {row.status}
            </p>
          </div>
        </div>
      ))}
      <div className="flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3">
        <div className="flex items-center gap-2.5">
          <ReceiptText className="size-4 text-amber-700" aria-hidden="true" />
          <p className="text-xs font-medium text-amber-900">Shop rent · December</p>
        </div>
        <p className="font-heading text-sm font-bold text-amber-900">৳45,000</p>
      </div>
    </div>
  );
}

function InventoryVisual() {
  const rows = [
    { name: "Oxford Formal Shirt", sku: "NT-SHT-002", stock: "0 units", status: "Out of stock", tone: "bg-rose-50 text-rose-700" },
    { name: "Canvas Tote Bag", sku: "NT-ACC-002", stock: "3 units", status: "Low stock", tone: "bg-amber-50 text-amber-700" },
    { name: "Premium Cotton Panjabi", sku: "NT-PAN-001", stock: "34 units", status: "In stock", tone: "bg-emerald-50 text-emerald-700" },
  ];
  return (
    <div className="space-y-3">
      {rows.map((row) => (
        <div
          key={row.sku}
          className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3"
        >
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-slate-900">{row.name}</p>
            <p className="mt-0.5 font-mono text-[0.6875rem] text-slate-500">{row.sku}</p>
          </div>
          <div className="flex shrink-0 items-center gap-3">
            <span className="text-xs font-medium text-slate-600">{row.stock}</span>
            <span className={`rounded-full px-2.5 py-1 text-[0.6875rem] font-semibold ${row.tone}`}>
              {row.status}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}

const IMPORT_STEPS = [
  { step: "01", label: "Upload CSV or Excel", done: true },
  { step: "02", label: "Map your columns", done: true },
  { step: "03", label: "Review validation & duplicates", done: true },
  { step: "04", label: "Confirm import", done: false },
];

function ImportVisual() {
  return (
    <ol className="relative space-y-3">
      {IMPORT_STEPS.map((item) => (
        <li
          key={item.step}
          className="flex items-center gap-3.5 rounded-xl border border-slate-200 bg-white px-4 py-3"
        >
          <span
            className={
              item.done
                ? "flex size-8 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700"
                : "flex size-8 shrink-0 items-center justify-center rounded-lg bg-blue-600 font-heading text-xs font-bold text-white"
            }
          >
            {item.done ? <Check className="size-4" aria-hidden="true" /> : item.step}
          </span>
          <p className="flex-1 text-sm font-medium text-slate-800">{item.label}</p>
          <span className="text-[0.6875rem] font-medium text-slate-400">
            {item.done ? "Sample" : "Next"}
          </span>
        </li>
      ))}
    </ol>
  );
}

function IntelligenceVisual() {
  const reports = [
    { name: "Sales report", meta: "Daily · 7 days" },
    { name: "Profit & loss", meta: "Monthly" },
    { name: "Product performance", meta: "Top 10 items" },
  ];
  return (
    <div className="space-y-3">
      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <p className="text-xs font-semibold text-slate-700">Report library</p>
        <ul className="mt-3 divide-y divide-slate-100">
          {reports.map((report) => (
            <li key={report.name} className="flex items-center justify-between gap-3 py-2.5">
              <span className="flex items-center gap-2.5 text-sm font-medium text-slate-800">
                <ChartNoAxesCombined className="size-4 text-blue-600" aria-hidden="true" />
                {report.name}
              </span>
              <span className="text-[0.6875rem] text-slate-500">{report.meta}</span>
            </li>
          ))}
        </ul>
      </div>
      <div className="rounded-xl border border-blue-100 bg-blue-50/60 p-4">
        <div className="flex items-center justify-between">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-blue-900">
            <Sparkles className="size-3.5 text-blue-600" aria-hidden="true" />
            Assistant preview
          </p>
          <span className="rounded-md bg-white px-2 py-0.5 text-[0.625rem] font-semibold text-amber-700">
            Sample — not live AI
          </span>
        </div>
        <p className="mt-3 text-sm leading-relaxed text-slate-700">
          &ldquo;Your best seller this week was Premium Cotton Panjabi. Three items are below their
          reorder level, led by Oxford Formal Shirt at zero units.&rdquo;
        </p>
      </div>
    </div>
  );
}

const ALSO_INCLUDED = [
  {
    icon: Tags,
    title: "Categories",
    description: "Group products so revenue can be read by category, not just item by item.",
  },
  {
    icon: Bell,
    title: "Notifications",
    description: "Low-stock alerts, out-of-stock warnings, import results and report-ready notices in one feed.",
  },
  {
    icon: Building2,
    title: "Multi-business switching",
    description: "Belong to several businesses and switch from the dashboard header without signing out.",
  },
  {
    icon: Users,
    title: "Role-based access",
    description: "Owner, manager, staff and viewer roles shape menus and actions — enforced again on the server.",
  },
  {
    icon: Settings,
    title: "Business settings",
    description: "Profile, currency, invoice prefix and team management for business owners.",
  },
  {
    icon: UserRound,
    title: "User profile",
    description: "Personal details, preferred language and password controls — shared across your businesses.",
  },
];

export default function FeaturesPage() {
  return (
    <>
      <PageHero
        eyebrow="Features"
        title="Every module a small product business actually needs."
        description="No add-on maze, no twenty-step setup. Each part of BizMind AI is built around one clear job — and they all share the same data, so the picture stays consistent."
      >
        <div className="flex flex-wrap gap-2">
          {JUMP_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-sm font-medium text-slate-700 shadow-card transition-colors hover:border-blue-200 hover:text-primary focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none"
            >
              {link.label}
            </Link>
          ))}
        </div>
      </PageHero>

      <DeepDive
        id="overview"
        eyebrow="Business overview"
        title="Know where your shop stands before your first cup of tea."
        description="The dashboard opens on the numbers that matter most, with a date range you control and comparisons that tell you whether things are actually getting better."
        bullets={[
          "Five headline KPIs: revenue, net profit, expenses, orders and products in stock — each with a change indicator against the previous period.",
          "Date presets for Today, Last 7 days and This month, plus a custom range for busy seasons or quiet weeks.",
          "Sales trend, revenue vs expenses and profit trend charts with daily, weekly and monthly views.",
          "Best-selling products, category contribution, inventory health and anything running low — side by side.",
        ]}
        icon={LayoutDashboard}
        visual={<OverviewVisual />}
        visualLabel="Overview snapshot"
      />

      <DeepDive
        id="sales"
        eyebrow="Sales & expenses"
        title="Sales in a few taps. Expenses out of the shoebox."
        description="Record what you sold and what it cost to run the shop on the same day — so profit is something you know, not something you estimate at month end."
        bullets={[
          "Multi-item sales with price snapshots, optional customer name, discount and notes.",
          "Cash, card, mobile banking and bank transfer payment methods on every sale and expense.",
          "Sequential invoice numbers per business, with a downloadable invoice document.",
          "Expense categories for rent, salaries, transport, packaging, utilities and more, with monthly summaries.",
        ]}
        icon={ShoppingCart}
        reverse
        visual={<SalesVisual />}
        visualLabel="Recent activity"
      />

      <DeepDive
        id="inventory"
        eyebrow="Inventory"
        title="Stock that warns you before a bestseller hits zero."
        description="Set a reorder level for each product and let BizMind AI watch the shelf for you. Every stock change is logged as a movement, so you can always trace where the units went."
        bullets={[
          "Per-product current stock and low-stock threshold, with automatic status: in stock, low stock or out of stock.",
          "Stock in, stock out and adjustment movements with a note, reference and timestamp.",
          "Low-stock alerts surfaced on the overview, in notifications and in the inventory module.",
          "Current stock value based on purchase price, so you know how much cash is sitting on your shelves.",
        ]}
        icon={Package}
        visual={<InventoryVisual />}
        visualLabel="Stock levels"
      />

      <DeepDive
        id="import"
        eyebrow="Data import"
        title="Your existing spreadsheets are welcome here."
        description="Moving from Excel or CSV should not mean retyping hundreds of rows. The import wizard walks you through each step and shows you exactly what will happen before anything is saved."
        bullets={[
          "Upload CSV or Excel files for products, sales or expenses.",
          "Preview the uploaded columns and map them to BizMind fields — no strict template required.",
          "Row-level validation shows errors and warnings with the exact column and reason.",
          "Duplicate detection with a choice to skip, update existing records or stop the import, plus a complete import history.",
        ]}
        icon={FileSpreadsheet}
        reverse
        visual={<ImportVisual />}
        visualLabel="Import workflow"
      />

      <DeepDive
        id="intelligence"
        eyebrow="Reports & AI assistant"
        title="Turn the numbers into a decision — and a conversation."
        description="Ready-made reports cover the questions you ask every month. When you want a plain-language explanation, the AI Business Assistant is there to ask — in English or Bangla."
        bullets={[
          "Six report types: sales, profit & loss, expenses, product performance, inventory and monthly comparison.",
          "Consistent report layout with summary metrics, tables, charts and export to PDF or Excel.",
          "Chat workspace with conversation history, suggested questions and a language toggle for English and Bangla.",
          "Every answer will be grounded in your own business data through the backend LLM service; demo replies are always labelled as samples.",
        ]}
        icon={Sparkles}
        visual={<IntelligenceVisual />}
        visualLabel="Reports & assistant"
      />

      <section className="bg-slate-50/60">
        <div className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-[0.16em] text-blue-700 uppercase">
              Also included
            </p>
            <h2 className="mt-3 font-heading text-3xl font-bold tracking-[-0.03em] text-slate-900 sm:text-4xl">
              The supporting pieces that hold it together
            </h2>
          </div>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {ALSO_INCLUDED.map((item) => (
              <div
                key={item.title}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card"
              >
                <span className="flex size-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                  <item.icon className="size-5" aria-hidden="true" />
                </span>
                <h3 className="mt-4 font-heading text-base font-semibold text-slate-900">{item.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{item.description}</p>
              </div>
            ))}
          </div>

          <div className="mt-10 flex flex-col items-start justify-between gap-4 rounded-2xl border border-blue-100 bg-white p-6 shadow-card sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <ShieldCheck className="mt-0.5 size-5 shrink-0 text-blue-600" aria-hidden="true" />
              <p className="max-w-2xl text-sm leading-relaxed text-slate-600">
                <span className="font-semibold text-slate-900">How the preview works:</span> this
                build ships the complete interface for the overview experience with sample data.
                Other modules are scaffolded with planned screens and a typed API contract, ready to
                connect once the backend arrives.
              </p>
            </div>
            <Button asChild size="lg" className="h-11 shrink-0">
              <Link href="/dashboard">
                Open the demo
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      <CtaBand />
    </>
  );
}
