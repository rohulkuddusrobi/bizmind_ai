# BizMind AI — Development Guide

| | |
| --- | --- |
| **Audience** | Frontend developers extending the Next.js app, backend developers connecting Django + Oracle, reviewers |
| **Last updated** | 2026-12-26 |
| **Companion documents** | [`PROJECT_SPEC.md`](./PROJECT_SPEC.md) · [`API_CONTRACT.md`](./API_CONTRACT.md) · [`DATA_MODELS.md`](./DATA_MODELS.md) · [`DATABASE_DESIGN.md`](./DATABASE_DESIGN.md) |

---

## 1. Prerequisites and quick start

- **Node.js 20.9 or later** (built and verified with Node 22.20, npm 11.14).
- No backend, database or environment variables are required to run the preview.

```bash
cd frontend
npm install
cp .env.example .env.local   # optional — defaults work out of the box
npm run dev
```

Open <http://localhost:3000>. Sign in with **`owner@bizmind.ai`** / **`Demo@1234`** or use
"Fill demo details" on `/login`.

| Script (`frontend/package.json`) | Command | Purpose |
| --- | --- | --- |
| `npm run dev` | `next dev` | Development server with Turbopack |
| `npm run build` | `next build` | Production build (also runs TypeScript and generates route types) |
| `npm run start` | `next start` | Serve the production build |
| `npm run lint` | `eslint` | ESLint with `eslint-config-next` (must finish with zero errors and zero warnings) |
| `npm run typecheck` | `next typegen && tsc --noEmit` | Regenerate Next route types, then strict type-check |

### Environment variables

| Variable | Values | Default | Notes |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_API_BASE_URL` | URL | `/api/v1` | Absolute URL needed when the API is on another origin (e.g. `http://localhost:8000/api/v1`) |
| `NEXT_PUBLIC_DATA_SOURCE` | `mock` \| `api` | `mock` | Chooses the mock or real implementation of every service |
| `NEXT_PUBLIC_MOCK_LATENCY_MS` | integer ≥ 0 | `500` | Artificial delay in mock mode so loading states are exercised; `0` disables it |

`NEXT_PUBLIC_*` values are embedded in the browser bundle. **Never put secrets in them.** Values are
read once in `src/config/env.ts`.

---

## 2. Architecture

### 2.1 Directory map

```text
frontend/
  src/
    app/                          Routes only — thin pages, layouts, metadata
      layout.tsx                  Fonts, metadata, TooltipProvider, Toaster
      globals.css                 Design tokens, utilities, keyframes, reduced-motion rules
      (public)/                   /, /about, /features, /pricing, /contact, /terms, /privacy
      (auth)/                     /login, /register, /forgot-password (AuthShell wrapper)
      (dashboard)/dashboard/      /dashboard and all module routes (DashboardShell wrapper)
    components/
      ui/                         shadcn/ui primitives (generated, restyled — treat as vendored)
      layout/                     Site header/footer, auth shell, dashboard sidebar/topbar/switcher/bell
      shared/                     Brand, BusinessAvatar, PageHero
    features/
      landing/components/         Landing page sections
      marketing/components/       Pricing table, contact form, legal document
      auth/components/            Login/register/forgot forms, PasswordInput
      business/business-provider.tsx   Active business, memberships, role checks
      dashboard/components/       Overview widgets, charts, ModulePlaceholder, settings/profile previews
    config/                       env, site (+ BUSINESS_TYPE_LABELS), navigation, permissions, charts, demo
    lib/                          format, date, api-error, utils (cn)
    schemas/                      Zod schemas for forms
    services/
      api/                        http-client + one file per backend module (real API)
      mock/                       Preview layer: data/, auth.mock, business.mock, dashboard.mock,
                                  notifications.mock, stubs.ts, mock-utils.ts
      index.ts                    Service facade: picks api or mock from env; re-exports error helpers
    types/                        Domain + API contract types (one file per module, barrel index.ts)
  next.config.ts                  cacheComponents, partialPrefetching, Tailwind turbopack rule
  components.json                 shadcn configuration (radix-nova style, alias @/components/ui)
```

Root-level docs live one level above (`E:\bizmind ai\`), as does `design-system/bizmind-ai/MASTER.md`.

### 2.2 Rendering model

- **Server Components by default.** Pages (`page.tsx`), layouts, public marketing sections and static
  chrome do not carry `"use client"`.
- **Client Components only when needed**: state/effects, event handlers, Radix interactive primitives,
  React Hook Form, and Recharts. They live mostly under `features/**/components` and
  `components/layout`.
- **Next 16 specifics in use** (`next.config.ts`): `cacheComponents: true`, `partialPrefetching: true`.
  Consequences:
  - Do **not** use `useSearchParams()` in client components without a Suspense boundary (the app
    avoids it entirely today — dashboard range state is local React state).
  - Do not export `runtime`/`dynamic` segment configs expecting legacy behaviour; the dashboard is
    pre-rendered statically and fetches data in the browser through services.
  - Route types are generated during `next build` or `next typegen`. After adding, renaming or deleting
    a route, run `npm run typecheck` (it runs `next typegen` first) so stale `.next/types` entries do
    not cause phantom errors.
- **React 19 lint rule `react-hooks/set-state-in-effect` is enforced.** Do not call `setState`
  synchronously at the top of a `useEffect`. The dashboard uses a request-key pattern: the effect only
  calls `setState` inside promise callbacks, tagging each result with a key
  (`${businessId}|${preset}|${from}|${to}|${reloadToken}`), and renders the skeleton whenever
  `state.key !== requestKey`. Copy this pattern for new data-driven screens.
- **Recharts** must stay inside client components ("use client" at the top of chart files).

### 2.3 Request flow

```text
Page (Server Component)
  └── Feature component ("use client")
        ├── useBusiness()                         active business, role, can(permission)
        └── service call from "@/services"        e.g. dashboardService.getOverview(businessId, query)
              ├── NEXT_PUBLIC_DATA_SOURCE=mock → services/mock/*.mock.ts
              └── NEXT_PUBLIC_DATA_SOURCE=api  → services/api/*.api.ts → http-client → Django REST
                    ApiError { code, status, message, details[] }
```

UI components **never** call `fetch` or `axios` directly, never build API URLs, and never read tokens.
Everything goes through the typed service facade.

---

## 3. Data layer

### 3.1 Service facade (`src/services/index.ts`)

- Exports one typed service instance per module: `authService`, `businessService`, `dashboardService`,
  `notificationService`, `productService`, `categoryService`, `saleService`, `expenseService`,
  `inventoryService`, `importService`, `analyticsService`, `assistantService`.
- With `NEXT_PUBLIC_DATA_SOURCE=api` every service is the real API implementation; otherwise the mock.
- Re-exports `ApiError`, `isApiError`, `getErrorMessage`, `toFieldErrors`, `setAuthTokenProvider`.

### 3.2 HTTP client (`src/services/api/http-client.ts`)

- `apiRequest<T>(path, options)` — sends JSON (or `FormData` untouched), unwraps `data`.
- `apiListRequest<T>(path, options)` — unwraps `data` (array) + `meta.pagination` into
  `PagedResult<T>`.
- Options: `method`, `body`, `query` (null/undefined/empty values are omitted), standard `RequestInit`.
- Attaches `Authorization: Bearer <token>` from the token provider, `Accept: application/json`,
  `Content-Type: application/json` for non-FormData bodies; always `cache: "no-store"`.
- Error normalisation: error envelope → `ApiError.fromResponse`; network failure → `NETWORK_ERROR`
  (status 0); non-JSON or non-envelope responses → `HTTP_<status>` or `INVALID_RESPONSE`.
- **Auth wiring (M1):** call `setAuthTokenProvider(() => session.accessToken)` once from the session
  layer, handle `TOKEN_EXPIRED` by calling `/auth/refresh` and retrying once, and redirect to `/login`
  on refresh failure. Never import the token into components.

### 3.3 Adding a new module (checklist)

Use Products as the template (`types/catalog.ts` → `services/api/products.api.ts` → UI).

1. **Types** — add/extend interfaces in `src/types/<module>.ts` and export them from `src/types/index.ts`.
2. **Contract** — document endpoints, payloads, errors and role permissions in `API_CONTRACT.md`; add
   field tables to `DATA_MODELS.md`; update `DATABASE_DESIGN.md` if persisted.
3. **API service** — create `src/services/api/<module>.api.ts` exporting a `<module>ApiService`
   object typed with the service interface from `src/types`; nested tenant paths use
   `/businesses/${encodeURIComponent(businessId)}/...`.
4. **Mock service** — create `src/services/mock/<module>.mock.ts` with deterministic sample data and
   `mockDelay()`. Keep demo data in `services/mock/data/` separate from real services. Throw
   `ApiError` for realistic failures (validation, not found, conflict). Never return fake success for
   mutations that should not pretend to persist; if the mock cannot work yet, leave the stub in place.
5. **Facade** — register the service in `src/services/index.ts` with `pick(apiService, mockService)`.
6. **UI** — build feature components in `src/features/<module>/components/` with loading skeleton,
   empty state, error + retry, and accessible markup; page files in
   `src/app/(dashboard)/dashboard/<module>/page.tsx` stay thin (metadata + feature component).
7. **Navigation & permissions** — routes already exist in `src/config/navigation.ts`; add a new
   `Permission` to `types/auth.ts` only if none of the existing ones fit, update
   `config/permissions.ts` and the matrix in `PROJECT_SPEC.md §5` / `API_CONTRACT.md §11`.
8. **Verify** — `npm run lint`, `npm run typecheck`, `npm run build`, and a browser pass at 390 / 768 /
   1440 px with console clean (see §8).

### 3.4 Mock layer rules

- `mockDelay(ms?)` applies `env.mockLatencyMs` (or an override) and is called at the start of each mock
  method so loading skeletons are visible.
- Data is deterministic for a business (seeded by the business id in `services/mock/data/operations.ts`
  and `dashboard.mock.ts`), so dashboards do not shuffle between reloads.
- The dashboard mock validates `preset`, `from`, `to`, range length (≤ 366 days) and rejects future
  dates with `ApiError { code: "VALIDATION_ERROR", status: 422, details: [{ field, … }] }`.
- `createUnavailableMock<T>(feature)` (in `stubs.ts`) returns a Proxy whose every method rejects with
  `DEMO_NOT_AVAILABLE` (status 501). Modules without a mock must use it rather than inventing data.
- Demo auth uses in-memory state only; see `auth.mock.ts`. Tokens are placeholders and must never be
  treated as real credentials.
- Mutable mock state (e.g. updated business profile, notification read flags) lives in module-level
  stores so the dashboard and the bell stay consistent within a session.
- Anything authored as sample content (insights) travels with an explicit provenance field
  (`insights_source: "demo"`, `metadata.source: "demo"`) and the UI labels it.

### 3.5 UI error handling

```ts
import { getErrorMessage, isApiError, toFieldErrors } from "@/services";

try {
  await save(payload);
} catch (error) {
  if (form) {
    const fieldErrors = toFieldErrors(error);         // { field: message } from error.details
    for (const [field, message] of Object.entries(fieldErrors)) form.setError(field, { message });
  }
  toast.error(getErrorMessage(error));                 // user-safe message
}
```

Rules: show inline field errors when `error.details[].field` matches a form field; otherwise show an
alert or toast. Distinguish "not available yet" (`DEMO_NOT_AVAILABLE`) from real failures when writing
copy. Never surface raw stack traces or `error.toString()`.

---

## 4. Multi-tenancy and permissions

- **The browser never has authority.** `business_id` is a selector. Every tenant request goes under
  `/api/v1/businesses/{business_id}/…`, and the backend must resolve the caller's active membership and
  role before touching data (`API_CONTRACT.md §11`).
- **Frontend helpers:**
  - `useBusiness()` → `{ status, memberships, activeBusiness, activeMembership, role, can, switchBusiness, reload }`.
    Use `can("permission")` to hide or disable actions that the role cannot perform — and still
    handle a `403` gracefully if the server disagrees.
  - `hasPermission(role, permission)` and `ROLE_PERMISSIONS` from `src/config/permissions.ts`.
  - `DASHBOARD_NAV` items declare their `permission`; `DashboardSidebar` / `MobileNav` filter by
    `can(permission)`.
- **Data fetching pattern:** read `activeBusiness.id` from `useBusiness()` and pass it as the first
  argument to the service call; include it in the effect's request key so switching business
  re-fetches and stale responses are discarded (use a `cancelled` flag and ignore results whose key
  no longer matches).
- **Page-level guards:** `SettingsPlaceholder` is the reference — when `!can("settings:view")` it
  renders a "restricted" screen without calling any service. Do the same for any new restricted page.
- **Business switching:** `BusinessProvider` validates the stored id (`localStorage`) against the
  memberships list, falls back to the default/first active membership, and calls
  `switchBusiness(id)` which persists the choice and shows a toast.
- **Backend checklist for every new endpoint:** membership lookup → status active → role permission →
  tenant-scoped queryset (`WHERE business_id = :id`) → object lookup inside that queryset (404 if not
  found) → validate cross-references belong to the same business.

---

## 5. UI and design system rules

Design tokens live in `src/app/globals.css` (`@theme inline`, `:root` OKLCH variables). The persisted
rationale is `design-system/bizmind-ai/MASTER.md`; where it differs, the implementation follows the
approved overrides: **blue-600 primary**, **Plus Jakarta Sans headings**, light theme only.

| Rule | Detail |
| --- | --- |
| **Public pages** | `slate-*` neutrals + `blue-*` accents + brand components (`PageHero`, `Card`, `Button`, `Brand`). Landing illustrations are built from tokens, not images |
| **Dashboard** | Semantic utilities: `bg-background`, `bg-card`, `text-foreground`, `text-muted-foreground`, `border-border`, `bg-muted`, `text-primary`, `text-success`, `text-warning`, `text-destructive`, `bg-sidebar*`. Status tones use `success` (emerald), `warning` (amber), `info` (sky/blue), `destructive` (rose) |
| **Charts** | Colors from `src/config/charts.ts` (`CHART_COLORS`, `CATEGORY_SERIES`, `INVENTORY_SERIES`) referencing `var(--chart-1..5)`. Use `ChartCard` + `ChartTooltip` for consistency; show an empty state when there is no data |
| **Fonts** | `font-sans` / `font-heading` = Plus Jakarta Sans (`--font-jakarta`); `font-mono` = JetBrains Mono (`--font-jetbrains`) for tabular numbers e.g. `tabular-nums`; `font-bengali` = Noto Sans Bengali (`--font-noto-bengali`) for Bangla text |
| **Shape & depth** | Cards `rounded-xl`/`rounded-2xl` with `border border-border` (dashboard) or `border-slate-200` (public) + `shadow-card`; floating menus `shadow-float`. No heavy gradients or glassmorphism |
| **Icons** | `lucide-react` only. No emojis as icons or status markers. Decorative icons get `aria-hidden="true"`; icon-only buttons need `aria-label` |
| **Motion** | Subtle fades/slides via `animate-fade-in`, `animate-slide-up`, `animate-scale-in`, short transitions. All motion is disabled under `prefers-reduced-motion` in `globals.css` |
| **Custom utilities** | `bg-dot-grid`, `bg-dot-grid-inverse`, `bg-line-grid`, `shadow-card`, `shadow-float`, `animate-*`, `font-heading`, `font-bengali` |
| **Class merging** | Always via `cn()` from `@/lib/utils` |
| **Numbers & dates** | `formatCurrency(value, { currency, compact? })`, `formatNumber`, `formatPercent`, `formatDate`, `formatRelativeTime`, `formatFileSize`, labels from `PAYMENT_METHOD_LABELS` / `SALE_STATUS_LABELS`. Money arrives as strings — convert with `toNumber` only for display |
| **shadcn primitives** | Generated with the `radix-nova` template: imports come from the consolidated `radix-ui` package and `cn` from the `cn` package (re-exported by `@/lib/utils`). `Input`, `SelectTrigger`, `TabsList` etc. default to compact heights — override with `h-10`/`h-11`/`h-9` to match surrounding controls. There is no `form.tsx`: use `Field`, `FieldLabel`, `FieldError`, `FieldDescription` with `register`/`Controller` and `aria-invalid` / `aria-describedby` |
| **Copy tone** | Clear, calm, specific. Buttons say what they do ("Record sale", "Send message"). Preview limitations are stated plainly ("Preview only — nothing is sent", "Sample insights — not live AI") |

### Shared building blocks

- `components/layout/`: `SiteHeader`, `SiteFooter`, `AuthShell`, `DashboardShell`, `DesktopSidebar`,
  `SidebarNav`, `MobileNav`, `DashboardTopbar`, `BusinessSwitcher`, `NotificationBell`, `UserMenu`.
- `components/shared/`: `Brand`, `PageHero`, `BusinessAvatar` (+ `businessTypeLabel`).
- `features/dashboard/components/`: `DashboardOverview`, `KpiCard`, `ChartCard`, `ChartTooltip`,
  `DateRangeFilter` (+ `CustomRangeForm`), `SalesTrendChart`, `RevenueExpensesChart`,
  `ProfitTrendChart`, `CategorySalesChart`, `InventoryStatusChart`, `TopProductsList`,
  `LowStockAlerts`, `RecentTransactions`, `AiInsightsCard`, `OverviewSkeleton`,
  `ModulePlaceholder`, `SettingsPlaceholder`, `ProfilePlaceholder`.

---

## 6. Forms and validation

- **Stack:** React Hook Form (`useForm`) + Zod schema (`zodResolver`) in `src/schemas/`.
- **Accessibility:** every control has a visible `FieldLabel` with `htmlFor`; errors use `FieldError`
  wired via `aria-describedby` and `aria-invalid`; hint text uses `FieldDescription`.
- **Payments / buttons:** `Button` with `disabled={isSubmitting}` and a spinner icon; `type="submit"`
  for the primary action, `type="button"` for everything else.
- **Error mapping:** server field errors from `ApiError.details` map onto form fields via
  `toFieldErrors(error)`; non-field errors render in an `Alert` with `role="alert"` above or below the
  form. Server error messages replace generic fallbacks for that field.
- **Server field names match form field names** (`email`, `full_name`, `password`, `sku`, …) so
  mapping needs no translation.
- **Preview-only forms** (contact, forgot password) must say so in the success state.

Existing reference implementations: `features/auth/components/login-form.tsx`,
`register-form.tsx`, `forgot-password-form.tsx`, `features/marketing/components/contact-form.tsx`.

---

## 7. Accessibility and responsive rules

- One `<h1>` per page; logical heading order; landmarks (`header`, `nav`, `main`, `footer`).
- Dashboard pages render inside `<main id="main-content">` with a "Skip to content" link
  (`DashboardShell`).
- Keyboard: every interactive element is reachable and has a visible focus ring
  (`focus-visible:ring-2 focus-visible:ring-ring/40`); Radix handles focus trapping in dialogs,
  sheets, popovers and dropdowns; Escape closes them.
- Color is never the only signal: stock status and sale status include text labels alongside tone.
- Each chart card pairs the visualization with readable context (KPI numbers, legend text, lists).
- **Responsive target:** 390 px phone, 768 px tablet, 1440 px desktop with **no horizontal page scroll
  at 390 px**. Wide tables go inside `overflow-x-auto` wrappers that are positioned (`relative`) so
  visually-hidden `sr-only` cells and dropdowns do not widen the document. If an `overflow-x-auto`
  block causes document overflow in Chrome, add `relative` to that wrapper.
- Touch targets ≥ 40 px for primary actions; mobile menus use the `Sheet` component.

---

## 8. Verification workflow

Run from `frontend/` before every handoff:

```bash
npm run lint         # zero errors and zero warnings
npm run typecheck    # regenerates route types, then strict tsc
npm run build        # production build must succeed and list all routes
```

Then smoke-test the production build:

```bash
npm run start -- -p 3100
```

| Route group | Paths | Expected |
| --- | --- | --- |
| Public | `/`, `/about`, `/features`, `/pricing`, `/contact`, `/terms`, `/privacy` | `200`, one `h1`, no console errors |
| Auth | `/login`, `/register`, `/forgot-password` | `200`, forms usable, validation messages announced |
| Dashboard | `/dashboard` | `200`, KPI/charts render in the browser after the mock latency, insights labelled sample |
| Modules | `/dashboard/products`, `/categories`, `/sales`, `/expenses`, `/inventory`, `/import`, `/analytics`, `/assistant`, `/notifications`, `/settings`, `/profile` | `200`, placeholder/preview screen, sidebar highlights the item |
| Flows | Login (demo + invalid), register (demo email → field error), contact, range presets/custom validation, business switch (role changes: Green Basket → Manager, Settings disappears), notification mark read | Behave as specified, keyboard operable |

Responsive/overflow check (Chrome headless or DevTools at 390 × 844, 768 × 1024, 1440 × 900):

```js
// In the browser console — document scrollWidth must equal innerWidth at 390 px
({ innerWidth, scrollWidth: document.documentElement.scrollWidth })
```

If `document.scrollWidth` exceeds `innerWidth`, locate the offending element and either let it wrap,
hide decorative overflow inside an `overflow-hidden` parent, or wrap the wide content in a positioned
`overflow-x-auto` container. Also confirm the browser console has no hydration warnings or `404`s.

**Definition of done for a UI change:** lint + typecheck + build clean; all affected routes return 200;
loading, empty, error and success states exist; keyboard and screen-reader basics hold; responsive
passes at the three widths; demo/real behaviour is labelled honestly; docs updated when contracts or
models change.

---

## 9. Conventions

| Area | Convention |
| --- | --- |
| Files | `kebab-case.ts(x)`; one component per file for feature components; route files are `page.tsx` / `layout.tsx` |
| Components | `PascalCase`; props interface named `<Component>Props` declared above the component; prefer named exports except Next.js pages/layouts |
| Hooks & helpers | `camelCase`; pure helpers in `src/lib`; constants in `src/config` |
| Imports | External packages first, then `@/` imports grouped (`components`, `config`, `features`, `lib`, `services`, `types`), then relative `./` imports |
| Types | `import type` for types; no `any`; prefer string literal unions mirrored in enums/tables; type service objects with the shared service interfaces so API and mock cannot drift |
| Client boundary | Add `"use client"` only to files that need hooks, handlers or browser APIs; keep pages and layouts server components |
| Routes | Route groups `(public)`, `(auth)`, `(dashboard)` do not appear in URLs. New dashboard pages go under `src/app/(dashboard)/dashboard/<slug>/page.tsx` |
| Metadata | Every `page.tsx` exports `metadata` (title, description) |
| Cleanup | No unused vars/imports (ESLint fails), no `console.log` in committed code, keep comments that explain *why* |
| Dependencies | Ask before adding a package. Current runtime deps: next, react, react-dom, lucide-react, recharts, react-hook-form, @hookform/resolvers, zod, radix-ui, sonner, class-variance-authority, cn, tw-animate-css (shadcn tooling: shadcn). `next-themes` was removed — toasts are pinned to light mode |

---

## 10. Backend handoff (Django + Oracle)

1. **Implement the contract.** Build endpoints exactly as specified in `API_CONTRACT.md` (paths,
   methods, envelopes, status codes, error codes, pagination). A DRF renderer/exception handler that
   wraps responses in `{ success, data, meta }` and `{ success, error, meta }` keeps views clean.
2. **Schema.** Create the Oracle schema from `DATABASE_DESIGN.md` (Django migrations + reviewed DDL).
   Keep enum values and column names identical to `DATA_MODELS.md`.
3. **Auth.** JWT access + rotating refresh tokens per `API_CONTRACT.md §2`. Add throttling on login
   and password reset. Tokens are sent by the frontend's `http-client` once `setAuthTokenProvider` is
   wired in the session layer (to be built in M1).
4. **Authorisation.** Implement the membership + permission checks in `API_CONTRACT.md §11` as a
   shared DRF permission/mixin. Every tenant queryset is filtered by `business_id`. Membership
   failures return `404`, permission failures `403`.
5. **Transactions.** Sale creation, refunds, stock movements and import commit must be transactional
   and enforce the invariants in `DATABASE_DESIGN.md §6`.
6. **Switch the frontend.** Set `NEXT_PUBLIC_DATA_SOURCE=api` and `NEXT_PUBLIC_API_BASE_URL`
   (e.g. `http://localhost:8000/api/v1`), configure CORS for the frontend origin with the
   `Authorization` header, and confirm every service call round-trips. Components need no changes
   because both sides share the TypeScript interfaces.
7. **Retire demo scaffolding** once real auth works: remove the demo credentials callout from
   `/login`, stop using `src/config/demo.ts`, replace the mock services, and add real route protection
   (server-side session check / middleware).
8. **Honesty rules stay.** Real assistant messages carry `metadata.source = "llm"` and `data_as_of`;
   dashboard insights from the backend set `insights_source = "ai"`. Remove the "sample" labels only
   when the data is genuinely live.

---

## 11. Suggested milestone order

1. **M1:** Django project, Oracle schema, auth endpoints, businesses/members endpoints, `/auth/me`,
   session layer, route protection, onboarding (create first business), settings & members screens.
2. **M2:** Categories, products, inventory ledger, notifications from stock events.
3. **M3:** Sales (create/detail/refund/invoice PDF) and dashboard overview computed live.
4. **M4:** Expenses, categories, summaries; connect dashboard expense KPIs.
5. **M5:** Data import pipeline (upload → preview → validate → commit → history).
6. **M6:** Reports and PDF/XLSX exports using §10.2 keys.
7. **M7:** AI assistant with grounded answers, Bangla support, conversation history, provenance.
8. **M8:** Plans/billing, audit logs, admin tooling, observability.

At each step: update the five root documents with any contract or model change in the same change set.

---

## 12. Pitfalls and troubleshooting

| Symptom | Cause / fix |
| --- | --- |
| `tsc` complains about deleted routes or `__InvalidParamMatchingKeys` | Stale `.next/types` — run `npm run typecheck` (regenerates types) or delete `.next` and rebuild |
| ESLint `react-hooks/set-state-in-effect` | You called `setState` synchronously at the start of an effect. Use the request-key pattern (§2.2) or derive state during render |
| Full-page horizontal scroll on mobile | An unclipped wide element (table, chart, decorative blob). Wrap tables in a `relative overflow-x-auto` container; clip decorative blobs inside an `overflow-hidden` ancestor |
| Radix popover/tooltip misplaced on mobile | A transform/scroll ancestor with `overflow-x-auto`; ensure the trigger is not clipped or use the default portal |
| Error says a hook is used outside provider | Wrap the subtree in `BusinessProvider` (already done by `app/(dashboard)/dashboard/layout.tsx`) or `TooltipProvider` (root layout) |
| Tailwind class has no effect | Confirm the utility exists in `globals.css` (`@theme inline` or custom utility) — Tailwind v4 has no `tailwind.config.js` token list |
| Recharts hydration error | A chart imported into a Server Component — move it into a `"use client"` file |
| Mock call resolves instantly and skeletons never show | `NEXT_PUBLIC_MOCK_LATENCY_MS=0` or blank in `.env.local`; restart dev server after changing env values |
| Currency shows `BDT 1,250` instead of `৳1,250` | Currency code not in `CURRENCY_SYMBOLS` or locale path bypassed; always format through `formatCurrency()` |
| `node_modules/next/dist/docs` referenced by `AGENTS.md` | Next 16 ships version-specific docs there; consult them before relying on memory for App Router APIs |

---

## 13. Commands cheat-sheet

```bash
# develop
npm run dev

# quality gates
npm run lint
npm run typecheck
npm run build

# production preview
npm run start -- -p 3100

# switch to the real API
# .env.local
# NEXT_PUBLIC_DATA_SOURCE=api
# NEXT_PUBLIC_API_BASE_URL=http://localhost:8000/api/v1

# reset generated state
Remove-Item -Recurse -Force .next      # PowerShell
rm -rf .next                           # bash / zsh
```
