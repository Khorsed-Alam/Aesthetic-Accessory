# Branching Strategy — Aesthetic Accessory

This repository follows a clean Gitflow-inspired branching model designed for clear code review, safe releases, and traceable feature history.

## Permanent Branches

| Branch | Purpose | Rules |
| --- | --- | --- |
| `main` | Stable production-ready baseline | Never push directly or rewrite history; only merge reviewed release PRs from `develop` |
| `develop` | Integrated development branch | Receives reviewed feature, bug-fix, and documentation PRs via `--no-ff` merges |

## Supporting Branch Prefixes

- **`feature/<short-topic>`** — New user-facing or backend capabilities branched from `develop` (for example `feature/payment-gateways`, `feature/animated-splash-screen`).
- **`fix/<short-topic>`** — Targeted bug or security fixes branched from `develop` or the affected feature branch (for example `fix/payment-security`).
- **`docs/<short-topic>`** — Architecture, database, setup, or repository documentation branched from `develop` (for example `docs/database-architecture`, `docs/payment-documentation`, `docs/project-documentation`).
- **`test/<short-topic>`** — Dedicated automated test suites when added to the repository.

Only create branches when real work exists for them. Avoid empty placeholder branches.

## Current Branch Topology

- `main` sits at the original initial commit (`2307e90 first commit`), containing the 205 Google Stitch HTML/PNG reference screens and design specification.
- `develop` integrates completed Phases 01–08 cleanly through eight merged feature branches (`feature/project-foundation` through `feature/order-management`).
- Active review branches kept open off `develop` (not auto-merged):
  - `feature/payment-gateways` (Phase 09 online payment gateways, `92%` pending external merchant sandbox credentials)
  - `fix/payment-security` (branched off `feature/payment-gateways` — PostgreSQL column grant fix + checkout notice scroll fix)
  - `feature/animated-splash-screen` (6-scene luxury editorial splash screen + callback bypass)
  - `docs/database-architecture`, `docs/payment-documentation`, `docs/project-documentation`

## Line Endings & Hygiene

- `.gitattributes` enforces LF (`* text=auto eol=lf`) across code/config files and marks images binary so Windows, macOS, and Linux contributors pass `npm run format:check` cleanly after checkout.
- `.gitignore` excludes `.env`, `.env.*` (except `.env.example`), `*.local`, `dist/`, `node_modules/`, and Supabase local artifacts.
