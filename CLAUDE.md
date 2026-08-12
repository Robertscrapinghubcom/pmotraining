# pmotraining — design contract

A PMO training app, built to match the **Zyte Customer Portal**'s stack, conventions
and look/feel. This file is the design contract: keep the two apps in lockstep.

## Purpose

Training material and tracking for PMO practice. Scope is still being defined — the
current app is the scaffold plus a landing page.

## Stack

| Layer | Choice | Version |
|---|---|---|
| Framework | Next.js, App Router (RSC) | `16.2.12` |
| UI runtime | React | `19.2.8` |
| Language | TypeScript (strict) | `6.0.3` |
| Styling | Tailwind CSS v4 (`@theme` tokens, `@tailwindcss/postcss`) | `4.3.3` |
| Fonts | Geist (`geist/font/sans` + `/mono`) | `1.7.2` |
| Validation | zod | `4.4.3` |
| Package manager | pnpm | `10.x` |
| Tests | vitest + Testing Library + jsdom | `4.1.10` |
| Lint | eslint (`eslint-config-next`) | `9.39.5` |
| Hosting | Vercel | — |

**Not yet installed** (add when there's an actual need — see "Deferred" below):
Prisma + Neon Postgres, Auth.js / NextAuth v5, nodemailer, `@anthropic-ai/sdk`.

## Conventions

- **Server components by default.** Data-fetching pages are `async` server components;
  add `export const dynamic = "force-dynamic"` when they must always reflect live data.
  Interactive widgets are separate `"use client"` files.
- **`server-only`** guards modules that hold secrets/DB/3rd-party clients (`src/lib/*`,
  `src/env.ts`).
- **Path alias `@/*` → `./src/*`**. Import as `@/components/ui`, `@/lib/cn`.
- **Typed env module** (`src/env.ts`) — read config there, never `process.env` scattered
  around. Server-only keys never reach the client.
- **API = route handlers** (`src/app/api/.../route.ts`) with `zod`-validated bodies;
  return `NextResponse.json`. Auth-guard every route with a `requireX()` / `assertX()` helper.
- **Tests** live next to code as `*.test.ts(x)`; pure helpers (formatting, status logic)
  are unit-tested.
- **Before shipping:** `pnpm tsc --noEmit && pnpm lint && pnpm test && pnpm build`.
- **Git workflow:** work on a branch → PR → the human merges (auto-deploys). `main` is
  protected. End commits with a `Co-Authored-By:` trailer.
- Verify UI changes with a real build; `rm -rf .next` if you hit stale route-type errors.

## Design tokens

`src/app/globals.css` holds the shared `@theme` block, copied verbatim from the portal.
**Tokens are the source of truth — never hard-code hex/spacing where a token exists.**

Brand = purple (`primary`), text/structure = navy (`secondary`), cool blue-grey neutrals.
**No magenta / "accent" hue** — deliberate; the app is purple-dominant.

## UI primitives (`src/components/ui/index.tsx`)

Plain server components composed from the tokens. Interactive widgets (Tabs, Dialog,
Collapsible) go in their own `"use client"` files.

- `Card` — `rounded-lg border border-neutral-200 bg-surface-cards shadow-sm`; passes `className`.
- `Badge` — `tone`: `green | red | amber | neutral` (fill `*-100`, text `*-600/700`); pill, uppercase, `text-xs`.
- `Button` — `variant`: `primary` (brand purple) `| secondary` (navy) `| outline | ghost | danger | soft`; `size`: `sm | md`. Focus ring `outline-primary-600`.
- `Input`, `Textarea` — shared field style, `focus:border-secondary-300`.
- `Label` — `mb-1 block text-xs font-bold uppercase tracking-wide text-neutral-500`.
- `SectionLabel` — small uppercase section heading.
- `StatCard` — `{ label, value, icon }` KPI tile.
- `Avatar` — `{ name, src }` (initials fallback).
- `ProgressBar` — `{ value }` 0–100.

**`cn` (`src/lib/cn.ts`) is a plain joiner — NOT tailwind-merge.**

> Gotcha: because there's no class de-duplication, don't append a second `border-*`
> colour to override one — the winner is undefined. For error/active states use a
> **ring** (`ring-2 ring-error-600`) or `outline`, which don't collide with `border`.

**Icons** live in `src/components/icons.tsx` as small inline-SVG components, sized via
`className="size-5"`. Add new ones in the same style rather than pulling an icon library.

## Look-and-feel rules of thumb

- **Purple is the brand accent; navy is text/structure.** No magenta.
- **Corners quiet** (`rounded-lg`/`md`), **shadows subtle** — lean on borders +
  `surface-*` contrast to separate regions, not heavy elevation.
- **Status by meaning:** success/warning/error ramps; fills at `*-100`, text/icons `*-600/700`.
- **Cards on `surface-bg`**, card interiors white (`surface-cards`), section bands
  `surface-sections`. Tables: sticky `bg-surface-sections` headers,
  `divide-y divide-neutral-200` rows, `hover:bg-neutral-50`.
- **Dense labels** use `text-2xs` (10px) uppercase tracking; body `text-sm`.
- Long lists/tables get `.scroll-elegant` + a `max-h-[..vh]` scroll container.
- Page shell: `mx-auto max-w-5xl px-6`, a header row with an
  `h1 text-2xl font-bold tracking-tight text-secondary-500` + muted subtitle.

## Jira integration

`src/lib/jira.ts` is a `server-only` Jira Cloud REST client. Two gotchas worth
knowing before touching it:

- **Auth is HTTP Basic `email:apiToken`**, not a bearer token. Both halves are
  required — the token alone gets a 401.
- **Search is `/rest/api/3/search/jql`.** The older `/rest/api/3/search` was removed
  by Atlassian in 2025, and pagination is by `nextPageToken`, not `startAt`.

"In progress" means the **literal status** `In Progress`, not `statusCategory`.
On the DOD board those differ: `Customer Feedback` and `Ready for DO` share the
In Progress *category* but are not in progress for our purposes (27 epics by
category vs 24 by status).

### Config

| Variable | Secret | Default |
|---|---|---|
| `JIRA_API_TOKEN` | yes | — (required) |
| `JIRA_EMAIL` | no | — (required) |
| `JIRA_SITE_URL` | no | `https://zyte.atlassian.net` |
| `JIRA_PROJECT_KEY` | no | `DOD` |

Jira vars are **optional in `src/env.ts` on purpose** — `next build` imports that
module while prerendering, so a hard failure would break builds in environments
with no credentials. `requireJiraConfig()` asserts them at call time instead and
names whichever is missing.

Local dev: put them in `.env.local` (gitignored). Deployments: `vercel env add`.

### Surfaces

- `src/app/epics/page.tsx` — `force-dynamic` server component, renders the table.
- `src/app/api/jira/epics/route.ts` — `GET`, returns `{ count, epics }`.
  **Currently unauthenticated** — see the security note in that file.

## Deferred from the house-style guide

These are in the portal guide but not wired up here yet, because there's nothing for
them to do in a scaffold. Add them at the point of need, matching the guide's versions:

- **Prisma + Neon Postgres** (`@prisma/client`, `@prisma/adapter-pg`) — needs a
  provisioned Neon DB and a `DATABASE_URL`. When added, restore the
  `db:generate` / `db:migrate` / `db:push` / `db:studio` scripts and change
  `vercel-build` to `prisma generate && prisma migrate deploy && next build`.
- **Auth.js / NextAuth v5** (`@auth/prisma-adapter`, `bcryptjs`) — depends on Prisma
  and needs an `AUTH_SECRET`.
- **nodemailer** (Mailgun SMTP) and **`@anthropic-ai/sdk`** (model `claude-opus-4-8`)
  — add if/when the app sends email or calls an LLM.
