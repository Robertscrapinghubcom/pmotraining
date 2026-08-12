# Retro — scaffold to live Jira-driven page in ~41 minutes

Built 2026-08-12: empty GitHub repo → Next.js app in the Zyte house style →
deployed on Vercel → public page rendering live Jira epics from the DOD project.

This is a repeatable demo. These notes exist so the next run is faster **without
becoming less real** — still genuinely deployed, still genuinely hitting Jira.

## Where the time actually went

Timings from git commit timestamps and the Vercel deployment log.

| Phase | Elapsed | What happened |
|---|---|---|
| Scaffold → all gates green | 13:21 → 13:35 (**14 min**) | package.json, configs, tokens, UI primitives, tests |
| First deploy → live hello world | 13:35 → 13:41 (**6 min**) | One failed deploy, diagnosed, fixed, redeployed |
| Jira client + page + tests | ~13:44 → 13:55 (**11 min**) | Client, helpers, page, route, 19 new tests |
| Token blocker → merged → live | 13:55 → ~14:02 (**7 min**) | Sensitive-env dead end, rebase conflict, deploy, verify |

**The integration was never the bottleneck.** The Jira client worked on its first
production request and returned the right 24 epics. Roughly **27 of the 41 minutes
were scaffolding and infrastructure friction** — all of it avoidable.

## What we got stuck on

Ordered by time lost.

### 1. Vercel ignored Next.js and failed the deploy (~6 min)

```
Error: No Output Directory named "public" found after the Build completed.
```

...despite `next build` succeeding. **Cause:** the `vercel-build` script the house-style
guide mandates suppresses Vercel's framework auto-detection, so the project was created
with `framework: null`.

**Next time:** commit `vercel.json` with `{"framework": "nextjs"}` *before* the first
deploy. This trap fires on every project that follows the Zyte guide.

### 2. The Jira token was unusable under the name it was stored (~5 min)

The token was in Vercel as `pmotraining2`, marked **sensitive**. That means:

- `vercel env pull` returns the literal string `[SENSITIVE]` — the value is unreadable
- renaming is refused: `You cannot change the key of a Sensitive Environment Variable (400)`

So it could not be migrated to a sensible name without re-entering the original token.

**Unblock used:** sensitive vars *are* still injected at runtime, so `src/env.ts` reads
`JIRA_API_TOKEN ?? pmotraining2`. Marked temporary; remove once re-added properly.

**Next time:** agree the exact variable name *before* the secret is stored — this costs
nothing up front and is unfixable afterwards.

### 3. Guessed dependency versions that don't exist (~4 min)

`jsdom@28.0.1` and `@testing-library/jest-dom@6.9.1` were invented. `pnpm install`
fails on the *first* bad version only, so each wrong guess is its own round-trip.

**Next time:** batch-resolve every package against the registry in one sweep before
writing `package.json`.

### 4. ESLint flat-config crash (~3 min)

`eslint-config-next` 16.x ships **native flat configs**; wrapping them in `FlatCompat`
crashes with `TypeError: Converting circular structure to JSON`. Import
`eslint-config-next/core-web-vitals` and `/typescript` directly and spread them.

### 5. `server-only` throws under Vitest (~3 min)

Its default entrypoint throws by design; Next swaps it for a no-op via the
`react-server` export condition, which Vitest doesn't apply. Its own `empty.js` is *not*
a valid subpath export, so aliasing to `server-only/empty.js` also fails. Use a local
stub — see [`test/stubs/server-only.ts`](../test/stubs/server-only.ts).

### 6. Smaller ones

- **pnpm blocks build scripts** (`esbuild`, `sharp`, `unrs-resolver`) → needs
  `onlyBuiltDependencies` in `package.json` and a reinstall.
- **Empty repo can't take a PR** — a PR needs a base branch, so the initial commit has
  to land on `main` regardless of the branch→PR convention.
- **`.gitignore` rebase conflict** — two branches both added Vercel entries, one of them
  auto-added by `vercel env pull`.
- **`vercel api` has no `-d` flag.** Bodies go via `-f key=value` or `--input`; `-d` is
  silently ignored and the request goes out with an empty body — which looks like a
  silent success.
- **Next rewrites `jsx` to `react-jsx`** in `tsconfig.json` on first build. Expected.

## Doing it faster next time

Target: **~15 minutes**, same realness.

### Clone, don't scaffold

This repo is the known-good starting point — house-style tokens, UI primitives, working
Jira client, test wiring, and the `vercel.json` framework pin all present and green.

```bash
gh repo create <new> --template Robertscrapinghubcom/pmotraining --private --clone
```

Saves phases 1 and 2 outright (~20 min). In a fresh repo, drop the `pmotraining2` alias
from `src/env.ts` and name the secret `JIRA_API_TOKEN` from the start.

### Pre-flight, before writing any code

1. **Name and set the secret first** — `vercel env add JIRA_API_TOKEN production preview development`.
   Getting this wrong is the one mistake that cannot be corrected later.
2. **Confirm the four unknowns up front**, because each one silently changes the output:
   site URL · account email (Basic auth needs `email:token`, not the token alone) ·
   project key (`DOD` = Data on Demand, vs `DODP`) · what "in progress" means.
3. **Verify the JQL through the Atlassian MCP connector before writing a client.** It's
   already authorised in Claude sessions and confirms the expected row count, so any
   later mismatch is unambiguously a client bug.

### Sequence that isolates failures

Deploy the skeleton **before** adding the integration. A failing deploy and a failing
API call then never overlap — which is exactly what turned phase 2 into a six-minute
detour.

```
clone → deploy skeleton (verify live) → add integration → deploy → verify live
```

### Watch for

- `statusCategory` vs literal `status` on DOD — 27 epics vs 24. Always confirm which.
- Git auto-deploy is **not** connected; `main` doesn't redeploy on merge. Either run
  `vercel git connect` once, or keep deploying with `vercel deploy --prod`.
