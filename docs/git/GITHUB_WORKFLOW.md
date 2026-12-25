# GitHub Workflow — Aesthetic Accessory

## Starting New Work

```bash
git checkout develop
git pull origin develop
git checkout -b feature/<short-topic>
```

For targeted bug fixes:
```bash
git checkout -b fix/<short-topic> develop
```

## Pre-Commit Verification Checklist

Before committing and pushing any code branch, run:

```powershell
npm.cmd run format:check
npm.cmd run typecheck
npm.cmd run lint
npm.cmd run build
```

Also check:
- `git status` shows no unintended files.
- `git diff --cached --name-only` contains no `.env.local`, service-role keys, merchant secrets, or `dist/` build outputs.

## Pushing & Opening a Pull Request

```bash
git push -u origin <branch-name>
```

1. Open a Pull Request targeting **`develop`** (or target the parent feature branch when stacking a fix like `fix/payment-security` → `feature/payment-gateways`).
2. Fill in the PR description sections: **What changed?**, **Why was it needed?**, **Main changes**, **Testing**, and **Notes**.
3. Wait for review and checks before merging. Never force-push shared branches (`main`, `develop`) and never push directly to `main`.

## Releasing to Production (`main`)

1. Ensure all target features are merged into `develop` and verified end-to-end.
2. Open a release PR from `develop` → `main`.
3. Verify Vercel preview build, Supabase migrations, and environment variables before approving the merge.
