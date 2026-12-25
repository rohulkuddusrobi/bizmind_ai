# BizMind AI — Project Specification

| | |
| --- | --- |
| **Product** | BizMind AI — Intelligent Business Decision Assistant for Small Businesses |
| **Document status** | Baseline for Milestone 0 (frontend foundation) |
| **Last updated** | 2026-12-26 |
| **Frontend** | Next.js 16.5.3 (App Router) · React 19.3 · TypeScript · Tailwind CSS v4 · shadcn/ui |
| **Backend** | Planned: Django REST Framework + Oracle Database (not yet built) |

Related documents: [`DATABASE_DESIGN.md`](./DATABASE_DESIGN.md) · [`API_CONTRACT.md`](./API_CONTRACT.md) · [`DATA_MODELS.md`](./DATA_MODELS.md) · [`DEVELOPMENT_GUIDE.md`](./DEVELOPMENT_GUIDE.md)

---

## 1. Product summary

BizMind AI is a multi-tenant SaaS workspace for small product businesses — clothing shops, grocery
stores, electronics retailers and general retail. Owners and their teams use it to record sales and
expenses, keep stock accurate, understand what is actually making money, and ask an AI assistant for
plain-language guidance drawn from their own business records.

The product promise is **calm clarity**: one place for the numbers that matter, professional reports,
useful alerts (low stock, falling profit, rising costs) and an assistant that explains *why* something
changed and *what to consider doing next* — in English or Bangla.

### The problem

Small product businesses usually run on notebooks, spreadsheets and memory. They can tell you what
sold today, but rarely which products make money after cost and expenses, how much stock is dead
capital, or what next month looks like. Existing tools are either accounting software built for
accountants or POS systems that stop at the receipt.

### What BizMind AI does about it

| Need | BizMind AI response |
| --- | --- |
| "How is my business doing?" | Business Owner Dashboard with revenue, profit, expenses, orders and stock KPIs, trends and period comparison |
| "What should I record?" | Fast entry for sales (with line items, discounts, payment method), expenses and stock movements |
| "Where is my money tied up?" | Live inventory status, stock valuation and low-stock alerts |
| "What is actually selling?" | Top products, category sales, product performance and profit & loss reports |
| "Can I move my existing records?" | Guided CSV/XLSX import with column mapping, validation, duplicate handling and history |
| "Explain it to me simply" | AI Business Assistant grounded in the business's own data (English / Bangla) |
| "I have staff" | Roles (Owner, Manager, Staff, Viewer), team memberships and several businesses per user |

---

## 2. Target users and personas

| Persona | Role in BizMind AI | Typical situation | What they need |
| --- | --- | --- | --- |
| **Shop owner** (primary) | Owner of one or more businesses | Runs a clothing boutique or grocery store, checks numbers on a phone in the evening | Overview that fits on a phone, profit picture, stock warnings, simple language |
| **Shop manager** | Manager | Runs day-to-day operations for an owner | Record sales, expenses, stock and imports; reports; no access to business settings or team |
| **Counter staff** | Staff | Sells at the counter, receives stock | Record sales and stock movements quickly; no expenses, reports or settings |
| **Accountant / silent partner** | Viewer | Reviews books monthly | Read-only dashboards, records and reports |
| **Platform administrator** | (Internal, future) | Operates the SaaS | Tenant management, plans, support tooling (outside this document) |

Seed demo persona: **Nusrat Jahan** (`owner@bizmind.ai`) — Owner of **Nova Threads** (clothing) and
Manager of **Green Basket Grocery** (grocery). She exists so the business switcher and role-based
interface can be evaluated before a backend exists.

---

## 3. Product principles

1. **Decision-first, not data-dump.** Every screen answers a question a shop owner actually asks.
2. **Honest by default.** Demo data is always labelled. Sample insights say "sample insights — not
   live AI". Planned modules show an honest scope screen instead of fake working screens.
3. **Multi-tenant by design.** A business is a tenant. `business_id` in the browser selects context;
   it never grants access. The backend authorises every request from the authenticated membership.
4. **Calm, premium interface.** Light theme, generous whitespace, one clear accent, restrained motion,
   no emoji as icons, no gradient-heavy decoration.
5. **Small screens are first-class.** A shop owner's phone is the most likely dashboard device.
6. **Local to the people who use it.** BDT-first currency formatting (`৳`, lakh/crore friendly compact
   notation), Asia/Dhaka default timezone, English now with Bangla (both interface language later and
   assistant replies) in the roadmap.
7. **Contract before code.** TypeScript models, the API contract, and the planned Oracle schema use the
   same names, types and enums.

---

## 4. Scope and milestones

### Milestone 0 — Frontend foundation (this delivery)

| Area | Delivered |
| --- | --- |
| Workspace | Next.js App Router project in `frontend/`, TypeScript strict, Tailwind v4, shadcn/ui, Lucide icons, Recharts, React Hook Form, Zod, Sonner |
| Design system | Tokens in `frontend/src/app/globals.css`; persisted guidance in `design-system/bizmind-ai/MASTER.md`; Plus Jakarta Sans (Latin), Noto Sans Bengali, JetBrains Mono |
| Public site | Landing, Features, Pricing, About, Contact, Terms, Privacy — responsive, accessible, real content |
| Authentication UI | Login (with demo credentials helper), Register, Forgot password — validated forms and explicit states; mock-only auth service |
| SaaS shell | Authenticated dashboard layout, collapsible desktop sidebar, mobile sheet navigation, topbar with business switcher, notification bell, user menu, skip link |
| Dashboard overview | Full KPI + charts + insights + low-stock + recent transactions screen backed by a deterministic mock through the service layer |
| Supporting pages | Profile and Business Settings (owner-only preview) screens |
| Module placeholders | Products, Categories, Sales, Expenses, Inventory, Data Import, Analytics & Reports, AI Business Assistant, Notifications |
| Backend preparation | Typed service layer for every module (API + mock implementations), env-based switch, API error normalisation, auth token hook, five root documents |

### Roadmap after Milestone 0

| Milestone | Theme | Highlights |
| --- | --- | --- |
| **M1** | Real auth & tenancy | Django REST + Oracle; JWT login/refresh/logout; session persistence; route protection; business onboarding; members & invitations |
| **M2** | Catalogue & stock | Categories, Products CRUD, opening stock, stock movements ledger, low-stock alerts generated as notifications |
| **M3** | Sales | Sale entry with line items and snapshots, invoice numbering and PDF, refunds, stock deduction |
| **M4** | Expenses | Expense categories, expense CRUD, summaries, dashboard/expense integration |
| **M5** | Data import | CSV/XLSX upload, preview, column mapping, validation, duplicate strategy, commit, history |
| **M6** | Analytics & reports | Sales, profit & loss, expenses, product performance, inventory and monthly comparison reports; PDF/XLSX export |
| **M7** | AI Business Assistant | Conversations, Bangla/English replies, insights grounded in business data, follow-up suggestions, clear provenance |
| **M8** | Billing & operations | Plans from the Pricing page, subscriptions, audit logs, admin tooling, observability |

---

## 5. Roles and permissions

Roles are held per **membership** (a user can be Owner of one business and Manager of another).

| Permission | Owner | Manager | Staff | Viewer | Used by |
| --- | :-: | :-: | :-: | :-: | --- |
| `dashboard:view` | ✅ | ✅ | ✅ | ✅ | Overview, Profile |
| `products:view` | ✅ | ✅ | ✅ | ✅ | Products, Categories |
| `products:manage` | ✅ | ✅ | — | — | Product create/edit/delete |
| `categories:manage` | ✅ | ✅ | — | — | Category create/edit/delete |
| `sales:view` | ✅ | ✅ | ✅ | ✅ | Sales list/detail |
| `sales:manage` | ✅ | ✅ | ✅ | — | Record sale, refund |
| `expenses:view` | ✅ | ✅ | — | ✅ | Expenses, expense categories list |
| `expenses:manage` | ✅ | ✅ | — | — | Expense CRUD |
| `inventory:view` | ✅ | ✅ | ✅ | ✅ | Stock levels, movements, summary |
| `inventory:manage` | ✅ | ✅ | ✅ | — | Stock in/out/adjustment |
| `imports:manage` | ✅ | ✅ | — | — | Data Import module |
| `analytics:view` | ✅ | ✅ | — | ✅ | Analytics & Reports |
| `assistant:use` | ✅ | ✅ | ✅ | ✅ | AI Business Assistant |
| `notifications:view` | ✅ | ✅ | ✅ | ✅ | Notification bell and page |
| `settings:view` | ✅ | — | — | — | Business Settings |
| `settings:manage` | ✅ | — | — | — | Edit business profile, invoicing, preferences |
| `members:manage` | ✅ | — | — | — | Invite, change role, remove members |

Notes:

- The matrix lives in `frontend/src/config/permissions.ts` and is duplicated in
  `API_CONTRACT.md §11`. **The frontend copy only shapes the interface.** The backend must enforce
  the same matrix (plus record-level ownership) on every request.
- Sidebar items, the Business Settings entry and page guards read this matrix via
  `useBusiness().can(permission)`.
- Owner is the only role that cannot be invited or assigned through the members API; ownership
  transfer is a separate future operation.

---

## 6. Multi-tenancy model

```text
User (person, global)
  └── BusinessMembership (role, status, is_default) ──► Business (tenant)
                                                            ├── categories, products
                                                            ├── sales → sale_items
                                                            ├── expense_categories, expenses
                                                            ├── stock_movements
                                                            ├── import_jobs
                                                            ├── notifications (per recipient)
                                                            └── assistant_conversations → messages
```

Rules:

1. Every tenant-owned row carries `business_id`. This includes child rows such as `sale_items` and
   `assistant_messages`, so a query can never accidentally cross tenants through a join.
2. User-level endpoints (`/auth/*`, `/me/businesses`) do not take a `business_id`.
3. Tenant endpoints are always nested: `/api/v1/businesses/{business_id}/...`. The server resolves the
   caller's membership for that business, requires `status = active`, and checks the role permission
   for the operation.
4. A `business_id` supplied by the client is a *selector*. It is never proof of access. The server
   returns `404 NOT_FOUND` for businesses the user does not belong to (preferred — it does not reveal
   that the tenant exists) and `403 FORBIDDEN` when the user is a member without the needed permission.
5. The frontend keeps the active business in `localStorage` under `bizmind.activeBusinessId`, validates
   it against the memberships returned by `GET /me/businesses`, and falls back to the default (or first)
   membership.

---

## 7. Module specifications

Legend for **Status**: ✅ delivered in Milestone 0 · 🟡 placeholder screen / contract ready · ⬜ planned.

### 7.1 Public marketing site — ✅

| Route | Purpose | Key content |
| --- | --- | --- |
| `/` | Landing page | Hero with product preview, social proof strip, feature showcase, how-it-works, AI assistant preview (clearly labelled sample), testimonials, pricing teaser, FAQ, closing CTA |
| `/features` | Capability detail | Feature sections mapped to modules, workflow, roles, FAQ |
| `/pricing` | Plans | Monthly/yearly toggle, three plans (Starter, Growth, Business), BDT indicative pricing, feature comparison table, FAQ — marked as indicative |
| `/about` | Mission & story | Problem, mission, principles, who it serves |
| `/contact` | Contact | Validated form (preview only, nothing sent) + contact channels + helpful links |
| `/terms`, `/privacy` | Legal preview | Plain-language draft documents carrying a "preview draft" notice |

Shared: `SiteHeader` (sticky, mobile sheet), `SiteFooter`, `PageHero`. Public pages use the
`slate` + `blue` palette and brand typography. All calls to action resolve to a real page.

### 7.2 Authentication UI — ✅ UI / 🟡 mock service

| Route | Screen | Behaviour in preview |
| --- | --- | --- |
| `/login` | Sign in | Demo credentials callout with "Fill demo details"; mock accepts only `owner@bizmind.ai` / `Demo@1234`; invalid credentials show an inline error; success routes to `/dashboard` |
| `/register` | Create account | Name, email, password (letter + number, 8–72 chars), confirm, terms checkbox; demo email returns `409 EMAIL_ALREADY_EXISTS` mapped to the email field; other valid emails create a browser-only profile and route to `/dashboard` |
| `/forgot-password` | Reset link | Validated email; always shows a neutral success message ("if an account exists…"); explicitly states no email was sent |

Auth pages use the split `AuthShell` (brand panel + form). Login/register/forgot are reachable from
the header and from each other.

Planned with M1: persisted session, refresh-token rotation, real route protection, logout revoking the
refresh token server-side, email verification, password reset completion screen.

### 7.3 Business Owner Dashboard — Overview — ✅

- **Route:** `/dashboard`
- **Data:** `dashboardService.getOverview(businessId, query)` → `DashboardOverview`
- **Range filter:** presets `today`, `7d` (last 7 days), `month` (this calendar month), and `custom`
  (`from`/`to`, inclusive). Validation: both dates required, valid calendar dates, `to ≥ from`,
  range ≤ 366 days, `to` not in the future. The same rules are enforced server-side.
- **Content:**
  - Greeting with the user's first name and active business context.
  - Five KPI cards: Total revenue, Net profit, Total expenses, Total orders, Products in stock — each
    with period comparison label, trend and hint.
  - Sales trend chart with Daily (14 days) / Weekly (8 weeks) / Monthly (6 months) toggle.
  - Revenue vs expenses bar chart and profit trend area chart for the selected range.
  - Category sales (donut) and inventory status (stock health) charts.
  - Top products (units sold, revenue, share).
  - AI Insights card — clearly badged **Sample insights** when `insights_source = "demo"`.
  - Low-stock alerts list with severity and suggested action link.
  - Recent transactions table (invoice, customer, amount, payment method, status).
- **States:** skeleton while loading; error panel with retry; zero-orders info banner for periods
  without sales; empty states for lists.
- **Mock:** deterministic, seeded per business, rolling windows anchored to today; switching business
  changes currency context, seed and numbers.

### 7.4 Business Settings — 🟡 owner-only preview

- **Route:** `/dashboard/settings` · **Permission:** `settings:view`
- Non-owners see a "restricted" screen explaining who can open settings; no data is requested.
- Preview shows the active business's profile summary and the planned sections: business profile,
  invoicing (prefix, currency, timezone), stock preferences (default low-stock threshold), team
  members and roles, danger zone.
- Planned (M1): profile update form (`PATCH /businesses/{id}`), members management
  (`/members`), ownership transfer, delete/deactivate business.

### 7.5 User Profile — 🟡 preview

- **Route:** `/dashboard/profile`
- Preview shows the signed-in user's details and current memberships with roles.
- Planned (M1): edit name/phone/avatar (`PATCH /auth/me`), change password
  (`POST /auth/change-password`), active sessions.

### 7.6 Notifications — ✅ bell / 🟡 page

- **Route:** `/dashboard/notifications` (placeholder page); bell in every dashboard topbar.
- **Types:** `low_stock`, `out_of_stock`, `import_completed`, `report_ready`, `assistant`, `system`.
- **Bell behaviour:** unread badge, recent list, mark one read, mark all read, link to the related
  module, retry on failure, empty and error states. Mock notifications are seeded per business and
  shared with the page in the same session.
- Planned: full history page with filters (`is_read`, `type`), pagination, delete, real-time refresh.

### 7.7 Products & Categories — 🟡 contract + placeholder

- **Routes:** `/dashboard/products`, `/dashboard/categories`
- **Capabilities planned:** searchable, filterable (category, stock status), sortable paginated product
  list; create/edit with validation (unique SKU per business, selling price ≥ 0, threshold ≥ 0);
  archive/delete; category CRUD with product counts; linking a product to a category expands it in
  product responses (`include=category`).
- **Stock:** `current_stock` is maintained by the stock ledger; editing a product does not silently
  change stock — movements do.
- **Services:** `productService`, `categoryService`.

### 7.8 Sales — 🟡 contract + placeholder

- **Route:** `/dashboard/sales`
- **Capabilities planned:** sales list with date, status, payment method and search filters; sale
  detail with line items; create sale (customer optional, one or more line items, optional price
  override, discount, payment method, status `completed` or `pending`); server numbers invoices from
  the business prefix; completed sales deduct stock through `stock_movements`; refunds reverse stock
  and status; invoice PDF link; cancel/void pending sales (future).
- **Snapshots:** line items store product name, SKU, unit price and unit cost at the time of sale so
  history is stable when products change.
- **Services:** `saleService`.

### 7.9 Expenses — 🟡 contract + placeholder

- **Route:** `/dashboard/expenses`
- **Capabilities planned:** expense list with date range, category, payment method, search and sort;
  create/edit/delete expense (category, description, amount > 0, date, payment method, reference);
  expense categories CRUD; summary endpoint with total, count, by-category breakdown and monthly
  series for the expenses chart/report.
- **Services:** `expenseService`.

### 7.10 Inventory — 🟡 contract + placeholder

- **Route:** `/dashboard/inventory`
- **Capabilities planned:** inventory summary (totals by stock status, stock value at purchase cost,
  low-stock list); stock levels table with status filter, category filter and sorting; movement
  ledger (in, out, adjustment, sale, return, opening) with reference type/id and note; record manual
  movement (`in`, `out`, `adjustment`) which updates `products.current_stock` transactionally and
  writes an immutable ledger row.
- **Status rules:** `out_of_stock` when `current_stock ≤ 0`; `low_stock` when
  `current_stock ≤ low_stock_threshold`; otherwise `in_stock`. Low/out events create notifications.
- **Services:** `inventoryService`.

### 7.11 Data Import — 🟡 contract + placeholder

- **Route:** `/dashboard/import`
- **Flow (8 steps):** choose entity type (products, sales, expenses) → upload CSV/XLSX → preview sheet
  → map columns (system field → uploaded header) → validate rows → review errors and duplicates →
  choose duplicate strategy (`skip`, `update`, `fail`) and commit → history.
- **Guarantees planned:** files validated by type and size; validation returns per-row issues with
  field, code, message and offending value; nothing is written until commit; commit is idempotent per
  job (`completed` jobs cannot be re-imported); summary persisted on the job.
- **Services:** `importService`.

### 7.12 Analytics & Reports — 🟡 contract + placeholder

- **Route:** `/dashboard/analytics`
- **Reports:** Sales, Profit & Loss, Expenses, Product Performance, Inventory, Monthly Comparison.
- **Common envelope:** `ReportDocument` = title, generated_at, currency, range, summary metrics, table
  (columns + rows + optional totals), optional chart (labels + series), notes. Column and summary keys
  per report are specified in `API_CONTRACT.md §10`.
- **Export:** `GET .../reports/{report_type}/export?format=pdf|xlsx` returns a time-limited
  `download_url` + `file_name` + `expires_at`.
- **Params:** `date_from`, `date_to`, `group_by` (`day` | `week` | `month`), `preset`
  (`today` | `7d` | `30d` | `month` | `custom`); monthly comparison takes `months`.
- **Services:** `analyticsService`.

### 7.13 AI Business Assistant — 🟡 contract + placeholder

- **Route:** `/dashboard/assistant`
- **Purpose:** answer business questions (e.g. "Why did profit drop this week?", "কোন পণ্য সবচেয়ে বেশি
  বিক্রি হচ্ছে?") using the business's own records, with suggested follow-up questions.
- **Conversation model:** conversations (title, language `en` | `bn`) and messages (role, content,
  language, status, metadata with `source` `llm` | `demo` | `rules`, `provider`, `model`, `intent`,
  `data_as_of`).
- **Honesty rules:** in the preview no live model is connected and the module is a placeholder; sample
  insights are labelled `demo`. Messages produced by a real LLM carry `source = "llm"` and `data_as_of`.
  Answers are decision support, never presented as guaranteed outcomes.
- **Services:** `assistantService`.

### 7.14 Billing & plans — ⬜ (public pricing only)

Plan limits (businesses, products, users, import rows) are described on `/pricing` as indicative.
Subscription, payment gateway and invoice history are future scope and are not modelled yet.

---

## 8. Information architecture

```text
/                         landing
/about  /features  /pricing  /contact  /terms  /privacy

/login  /register  /forgot-password

/dashboard                Overview
/dashboard/products       Products        (placeholder)
/dashboard/categories     Categories      (placeholder)
/dashboard/sales          Sales           (placeholder)
/dashboard/expenses       Expenses        (placeholder)
/dashboard/inventory      Inventory       (placeholder)
/dashboard/import         Data Import     (placeholder)
/dashboard/analytics      Analytics & Reports (placeholder)
/dashboard/assistant      AI Business Assistant (placeholder)
/dashboard/notifications  Notifications   (placeholder)
/dashboard/settings       Business Settings (owner-only preview)
/dashboard/profile        User Profile    (preview)
```

Navigation source of truth: `frontend/src/config/navigation.ts` (sections, labels, icons, required
permissions, descriptions).

---

## 9. Cross-cutting requirements

### 9.1 Visual design

- Light theme by default; white and soft slate-gray surfaces; a single professional blue accent;
  emerald/amber/rose reserved for semantic status; soft borders and restrained shadows; rounded cards.
- Typography: Plus Jakarta Sans for UI and headings, JetBrains Mono for numbers/code-like values,
  Noto Sans Bengali for Bangla text (`font-bengali`).
- No emojis as icons, no neon gradients, no decorative animation; motion is short and respects
  `prefers-reduced-motion`.
- Public pages use the slate/blue palette; the dashboard uses semantic tokens (`bg-background`,
  `text-muted-foreground`, `bg-card`, `text-primary`, `text-success`, `text-warning`, …).
- Tokens and usage rules: `design-system/bizmind-ai/MASTER.md` and `frontend/src/app/globals.css`.

### 9.2 Responsive behaviour

- Breakpoints verified at 390 px (phone), 768 px (tablet), 1440 px (desktop).
- No horizontal page scroll at 390 px. Wide tables scroll inside their own card container.
- Dashboard sidebar is fixed on `lg+` and becomes a sheet menu on smaller screens; KPI cards stack
  1 → 2 → 5 columns; charts collapse cleanly.

### 9.3 Accessibility

- Every route has one `h1` and landmarks (`header`, `nav`, `main`, `footer`).
- Skip-to-content link on the dashboard; visible focus rings on interactive elements; form labels,
  `aria-invalid`, `aria-describedby` for errors and hints; icon-only buttons have `aria-label`.
- Charts are paired with readable data (tables/lists or accessible labels); color is never the only
  signal for status (text labels accompany badges).
- Keyboard: dialogs/popovers/dropdowns from Radix are keyboard operable and close on Escape.

### 9.4 State handling

- Every data surface handles **loading, empty, success and error** (with retry).
- Buttons always do something meaningful: navigate, submit, open a dialog, download, or show an
  honest explanation of availability in the preview.
- Form submissions show pending state and prevent double submission; server errors are shown inline
  or as an alert.

### 9.5 Internationalisation and formatting

- All UI copy and content are in English today. Bangla interface strings are planned; tokens and
  `Noto Sans Bengali` are already loaded so Bangla content can be rendered immediately.
- Dates: calendar dates are `YYYY-MM-DD`; displayed in `en-GB` style (e.g. "26 Dec 2026").
- Money: fixed-precision decimal strings in transport; displayed with `formatCurrency()` (BDT `৳`
  with `en-IN` grouping; compact notation `K` / `L` / `Cr` for BDT and similar currencies).
- Assistant replies carry their own `language` field.

### 9.6 Security (frontend responsibilities toward the future backend)

- No secrets in `NEXT_PUBLIC_*` variables.
- Tokens are held outside React components (token provider injected via `setAuthTokenProvider`), never
  passed into UI props or logged.
- Tokens are **not** stored in `localStorage` once real auth lands (prefer HttpOnly refresh cookie or
  in-memory access token with selected strategy to be approved in M1).
- Preview auth is explicitly demo-only and not a security boundary.

### 9.7 Performance

- Server Components by default; Client Components only for interactivity or charts.
- Route-level code splitting via the App Router; Recharts lives inside client chart components.
- Images/icons are vector (Lucide) or inline SVG; no large bitmap assets on the landing page.
- Mock latency (default 500 ms) is configurable to 0 for tests.

---

## 10. Frontend architecture summary

```text
src/app/            routes only (thin pages, layouts, metadata)
src/components/     reusable UI: ui/ (shadcn), layout/, shared/
src/features/       feature-specific components and providers
src/services/       service facade + api/ (real) + mock/ (preview)
src/types/          domain and API contract types (single source for frontend)
src/schemas/        Zod schemas for forms
src/lib/            formatting, dates, API error helpers
src/config/         env, site, navigation, permissions, charts, demo constants
```

UI components never call `fetch`. They call typed services from `@/services`. The service facade picks
the `api` implementation or the `mock` implementation from `NEXT_PUBLIC_DATA_SOURCE`. See
`DEVELOPMENT_GUIDE.md` for the full rules.

---

## 11. Environment and configuration

| Variable | Values | Default | Purpose |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_API_BASE_URL` | URL, e.g. `http://localhost:8000/api/v1` | `/api/v1` | Base URL for all REST calls |
| `NEXT_PUBLIC_DATA_SOURCE` | `mock` \| `api` | `mock` | Chooses mock or real service implementations |
| `NEXT_PUBLIC_MOCK_LATENCY_MS` | integer ≥ 0 | `500` | Simulated latency in mock mode |

Preview demo credentials: `owner@bizmind.ai` / `Demo@1234` (defined in `src/config/demo.ts`, not valid
against a real backend).

---

## 12. Assumptions and constraints

- Currency defaults to BDT; businesses may choose BDT, USD, EUR, INR, PKR, LKR, NPR. Formatting is
  symbol + locale grouping, not accounting format.
- Calendar dates for sales and expenses are local business dates (`sale_date`, `expense_date`); all
  timestamps are UTC instants.
- One business operates in one currency and one timezone (the business's).
- Quantities are whole numbers in the current models; if fractional units become required (e.g.
  loose grocery items), the models and schema move to 3-decimal quantities (open decision).
- A user may belong to several businesses with different roles; switching business changes all
  tenant data, permissions and currency context.
- Product, sale and expense records in reports are derived per the formulas in
  `DATABASE_DESIGN.md §6` once the backend exists.

---

## 13. Explicitly out of scope for Milestone 0

- Django/Oracle backend implementation, real database, real JWT issuance.
- Real CRUD screens for Products, Categories, Sales, Expenses, Inventory, Import, Analytics, Assistant
  and Notifications history.
- Payment/billing integration, plan enforcement, email delivery (transactional email), file storage.
- Dark theme, Bangla interface translation (assistant language field is modelled only).
- POS integrations, offline mode, mobile apps, multi-warehouse inventory, purchase orders, payroll.

---

## 14. Open decisions for approval

| # | Decision | Current behaviour | Needed by |
| --- | --- | --- | --- |
| D1 | Pricing figures on `/pricing` are indicative placeholders in BDT (Starter free, Growth and Business monthly figures) | Approved as illustrative copy; label "indicative" | Before launch |
| D2 | BDT and `৳` as the default display currency and en-IN grouping | Implemented | M1 |
| D3 | Brand typography Plus Jakarta Sans with blue primary (design-system MASTER default overridden) | Implemented | — |
| D4 | Mock auth accepts only the demo credentials; registration creates a browser-only profile | Implemented | M1 replaces |
| D5 | Unbuilt modules show placeholder screens and reject with `DEMO_NOT_AVAILABLE` in mock mode instead of fake data | Implemented | Per milestone |
| D6 | Business Settings restricted to Owner (`settings:view`); Manager cannot open it | Implemented | M1 backend parity |
| D7 | Custom range validation shows inline errors; client and server both reject `from > to` rather than silently swapping | Implemented | M1 |
| D8 | Integer quantities vs fractional quantities for grocery | Integer | M2 |
| D9 | Token storage strategy for real auth (HttpOnly refresh cookie vs in-memory access token) | Not implemented | M1 |
| D10 | `404` vs `403` for non-member access to a tenant | `404` preferred | M1 |

---

## 15. Glossary

| Term | Meaning |
| --- | --- |
| **Business / tenant** | A customer's company workspace. All operational data belongs to exactly one business. |
| **Membership** | The link between a user and a business, carrying role and status. |
| **Active business** | The membership currently selected in the header business switcher. |
| **Demo / preview layer** | The in-browser mock service layer used while no backend is connected. |
| **`DEMO_NOT_AVAILABLE`** | Error code (HTTP 501 equivalent) returned by mock stubs for modules not yet implemented. |
| **Snapshot (sale item)** | Product name, SKU, price and cost copied into a sale line at sale time. |
| **Stock movement** | One immutable ledger row describing a change to a product's stock. |
| **Report document** | Uniform JSON envelope used by every analytics report endpoint. |
