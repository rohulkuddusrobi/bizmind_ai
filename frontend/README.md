# BizMind AI — Frontend

A production-quality, backend-ready frontend for **BizMind AI**, a multi-tenant SaaS
workspace that helps small product businesses (clothing, grocery, electronics, general
retail) track sales, expenses and inventory and act on clear business insights.

> **Preview status:** the backend is not connected yet. Public pages are complete, the
> dashboard overview runs on a labelled sample-data layer, and the remaining modules are
> honest "next milestone" screens. Nothing in the UI pretends to be live AI or real data.

## Tech stack

- **Next.js 16.5** (App Router, React 19.3, Turbopack, Cache Components)
- **TypeScript** (strict) with shared domain types in `src/types`
- **Tailwind CSS v4** with design tokens in `src/app/globals.css`
- **shadcn/ui** (Radix primitives) in `src/components/ui`
- **React Hook Form + Zod** for accessible, validated forms
- **Recharts** for dashboard charts
- **Lucide React** for icons, **Sonner** for toast notifications

## Getting started

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open <http://localhost:3000>.

### Demo account

| Field    | Value               |
| -------- | ------------------- |
| Email    | `owner@bizmind.ai`  |
| Password | `Demo@1234`         |

The demo owner belongs to two sample businesses — **Nova Threads** (clothing, Owner) and
**Green Basket Grocery** (grocery, Manager) — so the business switcher and role-based UI
can be tried from the header. Use "Fill demo details" on the sign-in page.

In mock mode, any non-demo email with a valid password creates a browser-only preview
session. Dashboard routes are not protected by middleware in this preview.

## Scripts

| Command             | Purpose                                             |
| ------------------- | --------------------------------------------------- |
| `npm run dev`       | Start the development server                        |
| `npm run build`     | Production build                                     |
| `npm run start`     | Serve the production build                          |
| `npm run lint`      | ESLint (Next.js config)                             |
| `npm run typecheck` | Regenerate Next route types and run `tsc --noEmit`  |

## Environment variables

See `.env.example`. Only `NEXT_PUBLIC_*` values are exposed to the browser.

| Variable                    | Default       | Notes                                              |
| --------------------------- | ------------- | -------------------------------------------------- |
| `NEXT_PUBLIC_API_BASE_URL`  | `/api/v1`     | Django REST base URL (absolute in local dev)       |
| `NEXT_PUBLIC_DATA_SOURCE`   | `mock`        | `mock` = preview data layer, `api` = real REST API |
| `NEXT_PUBLIC_MOCK_LATENCY_MS` | `500`       | Simulated network delay for mock responses         |

## Project structure

```text
src/
  app/
    (public)/          Landing, about, features, pricing, contact, terms, privacy
    (auth)/            Login, register, forgot password (split auth shell)
    (dashboard)/       /dashboard and module routes (shell wraps every page)
    layout.tsx         Fonts, metadata, tooltip provider, toaster
    globals.css        Design tokens, utilities, reduced-motion rules
  components/
    ui/                shadcn/ui primitives
    layout/            Site header/footer, auth shell, dashboard sidebar/topbar/menus
    shared/            Brand, business avatar, page hero
  config/              env, site, navigation, permissions, charts, demo constants
  features/
    landing/           Landing page sections
    marketing/         Pricing table, contact form, legal document
    auth/              Login/register/forgot-password forms + password input
    business/          BusinessProvider (memberships, active tenant, role checks)
    dashboard/         Overview widgets, charts, module placeholders
  lib/                 Formatting, date helpers, API error helpers, cn
  schemas/             Zod schemas for auth and contact forms
  services/
    api/               Typed fetch client + one service per backend module
    mock/              Preview data layer (businesses, notifications, dashboard)
    index.ts           Service facade: chooses api or mock via NEXT_PUBLIC_DATA_SOURCE
  types/               Shared domain + API contract types
```

## How data flows

UI components **never call `fetch` directly**. They import a typed service from
`@/services` (for example `dashboardService.getOverview(businessId, query)`).

- `NEXT_PUBLIC_DATA_SOURCE=mock` → the facade returns the preview mock for each service.
- `NEXT_PUBLIC_DATA_SOURCE=api` → the same calls hit the Django endpoints under
  `${NEXT_PUBLIC_API_BASE_URL}` with JSON envelopes and Bearer auth.

Modules whose screens are not built yet (`products`, `categories`, `sales`, `expenses`,
`inventory`, `import`, `analytics`, `assistant`) reject with `DEMO_NOT_AVAILABLE` in mock
mode instead of returning fake records. See `src/services/mock/stubs.ts`.

### Multi-tenancy

The selected `business_id` is only a selector, **never authorization**. The backend must
validate membership, role and object ownership on every request. The frontend mirrors the
role matrix in `src/config/permissions.ts` purely to shape the interface.

### Backend handoff

1. Implement the endpoints documented in `../API_CONTRACT.md`.
2. Set `NEXT_PUBLIC_DATA_SOURCE=api` and `NEXT_PUBLIC_API_BASE_URL`.
3. Provide the token provider via `setAuthTokenProvider` from `@/services` and handle
   `401` refresh in the session layer.
4. Remove the demo credentials callout and `/config/demo.ts` usage once real auth is live.

## Documentation

Project documentation lives in the repository root:

- [`../PROJECT_SPEC.md`](../PROJECT_SPEC.md) — scope, users, modules, milestones
- [`../DATABASE_DESIGN.md`](../DATABASE_DESIGN.md) — planned Oracle schema, ERD, indexes
- [`../API_CONTRACT.md`](../API_CONTRACT.md) — endpoints, payloads, errors, pagination
- [`../DATA_MODELS.md`](../DATA_MODELS.md) — TypeScript models and serialization rules
- [`../DEVELOPMENT_GUIDE.md`](../DEVELOPMENT_GUIDE.md) — conventions and how to extend

Design tokens and theme guidance are in [`../design-system/bizmind-ai/MASTER.md`](../design-system/bizmind-ai/MASTER.md).
