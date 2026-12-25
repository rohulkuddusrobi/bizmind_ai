import { Cpu, Shirt, ShoppingBasket, Store } from "lucide-react";

const BUSINESS_TYPES = [
  {
    icon: Shirt,
    name: "Clothing & fashion",
    description: "Track sizes, seasonal collections and fast-moving festive items.",
  },
  {
    icon: ShoppingBasket,
    name: "Grocery & daily needs",
    description: "Watch thin margins and reorder fast-selling staples before they run out.",
  },
  {
    icon: Cpu,
    name: "Electronics",
    description: "Follow higher-value stock and know which models actually earn.",
  },
  {
    icon: Store,
    name: "General retail",
    description: "One clear view of everything you sell, whether it is 20 items or 2,000.",
  },
];

export function AudienceStrip() {
  return (
    <section aria-labelledby="audience-heading" className="border-b border-slate-200/70 bg-slate-50/60">
      <div className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-14">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold tracking-[0.16em] text-blue-700 uppercase">
              Made for small product businesses
            </p>
            <h2
              id="audience-heading"
              className="mt-2 max-w-xl font-heading text-2xl font-bold tracking-[-0.025em] text-slate-900 sm:text-[1.75rem]"
            >
              Built around the way small shops actually work
            </h2>
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-slate-600">
            Not an enterprise suite. A focused tool for owners and small teams who need clarity
            without a consultant.
          </p>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {BUSINESS_TYPES.map((type) => (
            <div
              key={type.name}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card transition-shadow duration-200 hover:shadow-md"
            >
              <span className="flex size-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                <type.icon className="size-5" aria-hidden="true" />
              </span>
              <h3 className="mt-4 font-heading text-[0.9375rem] font-semibold text-slate-900">
                {type.name}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{type.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
