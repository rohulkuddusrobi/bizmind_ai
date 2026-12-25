import { ArrowUpRight, LayoutDashboard, Package, ReceiptText, ShoppingCart } from "lucide-react";

const REVENUE_POINTS = [142, 128, 136, 110, 118, 88, 97, 70, 78, 48, 60, 30];
const EXPENSE_POINTS = [168, 158, 162, 146, 150, 134, 139, 122, 127, 112, 118, 100];

const W = 520;
const H = 190;

function smoothPath(values: number[]): string {
  const step = W / (values.length - 1);
  const points = values.map((y, index) => ({ x: index * step, y }));
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i += 1) {
    const current = points[i];
    const next = points[i + 1];
    const midX = (current.x + next.x) / 2;
    d += ` C ${midX} ${current.y}, ${midX} ${next.y}, ${next.x} ${next.y}`;
  }
  return d;
}

/**
 * Static product illustration for the hero. It is decorative: the numbers are
 * hard-coded sample values and are not read from any service.
 */
export function DashboardPreview() {
  const revenuePath = smoothPath(REVENUE_POINTS);
  const expensePath = smoothPath(EXPENSE_POINTS);
  const revenueArea = `${revenuePath} L ${W} ${H} L 0 ${H} Z`;

  return (
    <div className="relative mx-auto w-full max-w-[600px]">
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-float">
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <span className="flex size-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
              <LayoutDashboard className="size-4" aria-hidden="true" />
            </span>
            <div>
              <p className="text-[0.8125rem] leading-tight font-semibold text-slate-900">
                Nova Threads
              </p>
              <p className="text-[0.6875rem] leading-tight text-slate-500">Business overview</p>
            </div>
          </div>
          <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[0.6875rem] font-medium text-slate-600">
            Last 7 days
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2.5 px-5 pt-4">
          {[
            { label: "Revenue", value: "৳4.42L", delta: "+12.4%" },
            { label: "Net profit", value: "৳1.72L", delta: "+8.1%" },
            { label: "Orders", value: "239", delta: "+5.2%" },
          ].map((kpi) => (
            <div key={kpi.label} className="rounded-xl border border-slate-100 bg-slate-50/60 p-3">
              <p className="text-[0.6875rem] font-medium text-slate-500">{kpi.label}</p>
              <p className="mt-1 font-heading text-base font-bold tracking-[-0.02em] text-slate-900 sm:text-lg">
                {kpi.value}
              </p>
              <p className="mt-0.5 flex items-center gap-0.5 text-[0.6875rem] font-medium text-emerald-600">
                <ArrowUpRight className="size-3" aria-hidden="true" />
                {kpi.delta}
              </p>
            </div>
          ))}
        </div>

        <div className="px-5 pt-4 pb-5">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-700">Revenue vs expenses</p>
            <div className="flex items-center gap-3 text-[0.6875rem] text-slate-500">
              <span className="flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-blue-600" aria-hidden="true" />
                Revenue
              </span>
              <span className="flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-amber-400" aria-hidden="true" />
                Expenses
              </span>
            </div>
          </div>

          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="h-auto w-full"
            role="img"
            aria-label="Sample chart showing revenue rising across the week while expenses stay below it"
          >
            <defs>
              <linearGradient id="hero-revenue-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--chart-1)" stopOpacity="0.22" />
                <stop offset="100%" stopColor="var(--chart-1)" stopOpacity="0" />
              </linearGradient>
            </defs>
            {[38, 76, 114, 152].map((y) => (
              <line
                key={y}
                x1="0"
                x2={W}
                y1={y}
                y2={y}
                stroke="var(--border)"
                strokeDasharray="4 6"
              />
            ))}
            <path d={revenueArea} fill="url(#hero-revenue-fill)" />
            <path
              d={expensePath}
              fill="none"
              stroke="var(--chart-3)"
              strokeWidth="2.25"
              strokeLinecap="round"
              strokeDasharray="1 0"
              opacity="0.85"
            />
            <path
              d={revenuePath}
              fill="none"
              stroke="var(--chart-1)"
              strokeWidth="2.75"
              strokeLinecap="round"
            />
            <circle cx={W} cy={REVENUE_POINTS[REVENUE_POINTS.length - 1]} r="5" fill="white" stroke="var(--chart-1)" strokeWidth="3" />
          </svg>

          <div className="mt-1 flex justify-between px-0.5 text-[0.625rem] text-slate-400">
            {["Sat", "Sun", "Mon", "Tue", "Wed", "Thu", "Fri"].map((day) => (
              <span key={day}>{day}</span>
            ))}
          </div>
        </div>
      </div>

      {/* Floating sample cards */}
      <div className="absolute -top-5 -right-3 hidden items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 shadow-float sm:flex lg:-right-8">
        <span className="flex size-8 items-center justify-center rounded-lg bg-rose-50 text-rose-600">
          <Package className="size-4" aria-hidden="true" />
        </span>
        <div>
          <p className="text-[0.75rem] leading-tight font-semibold text-slate-900">
            Oxford Formal Shirt
          </p>
          <p className="text-[0.6875rem] leading-tight text-slate-500">Out of stock · 0 units left</p>
        </div>
      </div>

      <div className="absolute -bottom-7 -left-3 hidden w-[260px] rounded-xl border border-slate-200 bg-white p-3.5 shadow-float sm:block lg:-left-10">
        <div className="flex items-center justify-between">
          <p className="flex items-center gap-1.5 text-[0.75rem] font-semibold text-slate-900">
            <span className="size-1.5 rounded-full bg-blue-600" aria-hidden="true" />
            Sample insight
          </p>
          <span className="rounded-md bg-amber-50 px-1.5 py-0.5 text-[0.625rem] font-semibold tracking-wide text-amber-700 uppercase">
            Demo
          </span>
        </div>
        <p className="mt-2 text-[0.75rem] leading-relaxed text-slate-600">
          Embroidered Eid Panjabi is down to 6 units. Reorder before the weekend rush.
        </p>
      </div>

      {/* Decorative mini tiles on large screens */}
      <div className="absolute top-1/2 -left-8 hidden -translate-y-1/2 flex-col gap-2 lg:flex xl:-left-14" aria-hidden="true">
        <span className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[0.6875rem] font-medium text-slate-600 shadow-card">
          <ShoppingCart className="size-3.5 text-blue-600" />
          New sale · ৳2,150
        </span>
        <span className="ml-5 flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[0.6875rem] font-medium text-slate-600 shadow-card">
          <ReceiptText className="size-3.5 text-amber-600" />
          Expense logged
        </span>
      </div>
    </div>
  );
}
