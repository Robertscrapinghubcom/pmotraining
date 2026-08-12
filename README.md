# pmotraining

PMO training app, built on the Zyte Customer Portal house style — Next.js App Router,
React 19, Tailwind v4 design tokens, Geist.

See [CLAUDE.md](CLAUDE.md) for the design contract (stack, conventions, tokens,
UI primitive API).

## Getting started

```bash
pnpm install
pnpm dev          # http://localhost:3000
```

## Scripts

| Script | Does |
|---|---|
| `pnpm dev` | Dev server |
| `pnpm build` | Production build |
| `pnpm start` | Serve the production build |
| `pnpm lint` | ESLint |
| `pnpm test` | Vitest (run mode) |

Before shipping:

```bash
pnpm tsc --noEmit && pnpm lint && pnpm test && pnpm build
```

## Layout

```
src/
  app/
    globals.css        # @theme design tokens — source of truth, copied from the portal
    layout.tsx         # Geist fonts + root shell
    page.tsx           # landing page
  components/
    icons.tsx          # inline-SVG icon set
    ui/index.tsx       # Card, Badge, Button, Input, StatCard, Avatar, ProgressBar, …
  lib/
    cn.ts              # plain class joiner (NOT tailwind-merge)
  env.ts               # typed, zod-validated env — the only place config is read
```
