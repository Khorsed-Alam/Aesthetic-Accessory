# Aesthetic Accessory

> **ছোটদের হাসি, বড়দের আস্থা।**  
> *Where Beauty Meets Trust.*

Full-stack e-commerce storefront and admin platform for women's and kids' accessories in Bangladesh.

## Tech Stack

- **Frontend:** React, TypeScript, Vite, Tailwind CSS v4, shadcn/ui, Lucide React, React Router DOM
- **State & Data:** TanStack Query, Zustand
- **Forms & Validation:** React Hook Form, Zod, `@hookform/resolvers`
- **Backend & Database:** Supabase (PostgreSQL, Auth, Storage, Edge Functions)
- **Tooling:** ESLint, Prettier, Git

## Project Structure

```text
src/
  assets/
  components/    # common/, layout/, ui/, product/, admin/
  pages/         # home/, women/, kids/, product/, cart/, checkout/, auth/, account/, orders/, admin/, static/
  hooks/
  contexts/
  lib/           # supabase.ts, env.ts, utils.ts, constants.ts
  services/
  stores/
  schemas/
  types/
  routes/
  styles/
supabase/
  migrations/    # Ordered PostgreSQL migrations (000001 → 000008)
  functions/     # Edge Functions (planned for Phases 08–09)
  seed.sql       # Idempotent starter seed data
docs/
  ARCHITECTURE.md
```

The 49 Google Stitch screen folders, `image_96ebd1.png/`, and `aesthetic_accessory_design_system.md` stay untouched at the repository root as visual reference assets.

## Getting Started

### 1. Prerequisites
- Node.js 20+ (verified on Node `v24.18.0`)
- npm 10+

### 2. Install Dependencies
```bash
npm install
```
*(On Windows PowerShell where `npm.ps1` execution is disabled, use `npm.cmd install`.)*

### 3. Configure Environment Variables
Copy `.env.example` to `.env.local` and fill in your public Supabase values:
```bash
cp .env.example .env.local
```

```env
VITE_SUPABASE_URL=https://<your-project-ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<your-publishable-or-anon-key>
VITE_SITE_URL=http://localhost:5173
VITE_CURRENCY=BDT
VITE_CURRENCY_SYMBOL=৳
```

> **Security:** Never prefix `SUPABASE_SERVICE_ROLE_KEY`, payment gateway secrets, or webhook secrets with `VITE_`. Server-side secrets belong exclusively in Supabase Edge Function secrets.

### 4. Development Commands

| Command | Description |
| --- | --- |
| `npm run dev` | Start Vite development server (`http://localhost:5173`) |
| `npm run build` | Run TypeScript build check and Vite production bundle |
| `npm run preview` | Preview the production bundle locally |
| `npm run typecheck` | Run TypeScript type checking (`tsc -b --noEmit`) |
| `npm run lint` | Run ESLint across `src/` and `vite.config.ts` |
| `npm run format` | Format `src/` with Prettier |
| `npm run format:check` | Check Prettier formatting |

## Documentation & Tracking

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — Complete architecture, table map, security notes, and Stitch route mapping
- [PROJECT_PROGRESS.md](PROJECT_PROGRESS.md) — Central phase-by-phase progress tracker
- [PHASE_01_REPORT.md](PHASE_01_REPORT.md) — Phase 01 initialization report
