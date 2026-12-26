# Git Workflow & Vercel Auto-Deployment — Aesthetic Accessory

**Repository:** `https://github.com/Khorsed-Alam/Aesthetic-Accessory.git` (`origin`)  
**Vercel Build Config:** [vercel.json](file:///f:/Aesthetic%20Accessory/vercel.json) (`framework: vite`, `buildCommand: npm run build`, `outputDirectory: dist`, SPA rewrite excluding `/api/*`)  
**Related Docs:** [BRANCHING_STRATEGY.md](file:///f:/Aesthetic%20Accessory/docs/git/BRANCHING_STRATEGY.md) · [GITHUB_WORKFLOW.md](file:///f:/Aesthetic%20Accessory/docs/git/GITHUB_WORKFLOW.md)

---

## 1. Existing Branch Structure (16 Branches — All Synced with `origin`)

| Role | Branch | Notes |
| --- | --- | --- |
| **Production** | `main` (`6ce31f1`) | Designated Vercel Production branch. Currently **4 commits ahead of `develop`** (`c2610de`, `28eb208`, `9825479`, `6ce31f1`). |
| **Integration** | `develop` (`1e3e073`) | Shared development branch for PR merges before releasing to `main`. |
| **Feature** | `feature/project-foundation` | Phase 01 setup & scaffolding |
| **Feature** | `feature/storefront-ui` | Phase 02–03 design system & storefront |
| **Feature** | `feature/product-catalog` | Phase 06 catalog & search |
| **Feature** | `feature/admin-products` | Phase 06 admin product CRUD |
| **Feature** | `feature/authentication` | Phase 05 auth & customer account |
| **Feature** | `feature/cart-wishlist` | Phase 07 server-synced cart & wishlist |
| **Feature** | `feature/checkout` | Phase 08 checkout & shipping |
| **Feature** | `feature/order-management` | Phase 08 orders & tracking |
| **Feature** | `feature/payment-gateways` | Phase 09 BD payment gateways |
| **Feature** | `feature/animated-splash-screen` | 6-scene luxury splash screen |
| **Fix** | `fix/payment-security` | Payment column grants & checkout scroll fix |
| **Docs** | `docs/database-architecture` | Database architecture documentation |
| **Docs** | `docs/payment-documentation` | Payment integration documentation |
| **Docs** | `docs/project-documentation` | Git & project documentation |

> All existing branches and history are preserved. Never delete, reset, overwrite, or force-push shared branches.

---

## 2. Branch Rules
1. **Production (`main`):** Never commit directly unless explicitly instructed. Merge reviewed work from `develop` (or approved release PRs).
2. **Task-Branch Matching:** Keep each feature, fix, or documentation update on its relevant branch (`feature/*`, `fix/*`, `docs/*`). Never mix unrelated changes into one commit.
3. **Uncommitted Changes Guard:** Always check `git status -sb` before switching branches. Never discard or stash silently without confirmation.
4. **New Branches:** If no existing branch matches a new task, confirm before creating a new branch from `develop` (or `main` when instructed).
5. **Secrets Protection:** Never stage or push `.env`, `.env.local`, service-role keys, SMTP passwords, API keys, or `dist/`. Verify with `git check-ignore -v .env.local` and `git diff --cached --name-only`.

---

## 3. Conventional Commit Format
Use clear, concise Conventional Commits matching what actually changed:

- `feat:` — new user-facing or backend feature (`feat: add email OTP verification flow`)
- `fix:` — bug or security fix (`fix: redirect staff users to admin after login`)
- `style:` — visual, logo, or responsive polish (`style: add gold crest logo and favicon`)
- `refactor:` — internal cleanup with no behavior change (`refactor: split account settings hub routes`)
- `docs:` — documentation updates (`docs: add GIT_WORKFLOW.md and auth guides`)
- `chore:` — tooling, config, or dependency updates (`chore: exclude /api from Vercel SPA rewrite`)

---

## 4. Standard 10-Step Development Workflow

1. **Identify branch:** Confirm which existing branch owns the task (ask before creating a new one).
2. **Check status:** `git status -sb` and `git branch -a`.
3. **Switch safely:** `git checkout <branch>` only when the working tree is clean (or properly isolated).
4. **Implement changes:** Keep edits strictly scoped to the task.
5. **Run verification:**
   ```powershell
   npm.cmd run format:check
   npm.cmd run typecheck
   npm.cmd run lint
   npm.cmd run build
   ```
   Do **not** commit or push if any check fails — report and fix first.
6. **Review diff:** `git status -sb` and `git diff --stat` (confirm zero secrets or unrelated files).
7. **Commit:** `git add <scoped-files>` then `git commit -m "<type>: <description>"`.
8. **Push safely:** `git push -u origin <branch>` (never `--force`).
9. **Verify push:** `git status -sb` and `git log --oneline -3`.
10. **Verify Vercel deployment:** Confirm Vercel detected the pushed commit, inspect build status, and record the Preview URL or Production URL.

---

## 5. Vercel Auto-Deployment Behavior

| Git Event | Expected Vercel Action |
| --- | --- |
| Push to **`main`** | **Production Deployment** (updates primary `https://<project>.vercel.app` domain) |
| Push to **`develop`** or any **`feature/*`**, **`fix/*`**, **`docs/*`** branch | **Preview Deployment** (unique preview URL per branch/commit) |
| Open / update **Pull Request** | **Preview Deployment** posted on GitHub PR checks |

### Required Vercel Project Settings (Verify in Dashboard)
1. **Git → Connected Git Repository:** `Khorsed-Alam/Aesthetic-Accessory`.
2. **Git → Production Branch:** `main`.
3. **Build & Development Settings:** Preset `Vite`, Build Command `npm run build`, Output Directory `dist` (matches [vercel.json](file:///f:/Aesthetic%20Accessory/vercel.json)).
4. **Environment Variables** *(configure in Vercel UI — never commit values)*:
   - `VITE_SUPABASE_URL` — `https://bvloasjlfxspghgzumjc.supabase.co` *(no trailing `/rest/v1/`)*
   - `VITE_SUPABASE_ANON_KEY` — public anon/publishable key *(never `service_role`)*
   - `VITE_CURRENCY` — `BDT`
   - `VITE_CURRENCY_SYMBOL` — `৳`
   - `AI_GATEWAY_API_KEY` *(server-only, optional if using Vercel OIDC for `/api/chat`)*

---

## 6. Troubleshooting
- **Vercel shows `"Authentication service is not configured yet"`:** Check `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in Vercel → Settings → Environment Variables, then trigger **Redeploy** (Vite reads `VITE_*` only at build time).
- **Prettier fails on Windows line endings:** Repo uses `.gitattributes` (`eol=lf`) and local `core.autocrlf=input`. Run `npm.cmd run format` on modified files.
- **Git push rejected (non-fast-forward):** Never force-push. Run `git fetch origin`, inspect divergence with `git log --oneline --graph --decorate HEAD..origin/<branch>`, and resolve safely.
- **`main` is ahead of `develop`:** Sync `develop` via a controlled merge or PR from `main` → `develop` before starting major new release branches so preview builds stay aligned.
- **`/api/chat` returns `404` locally:** Plain `vite dev` does not execute Vercel Serverless Functions; use `vercel dev` after linking or test on a Vercel Preview URL.
