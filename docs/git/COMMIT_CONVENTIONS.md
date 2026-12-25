# Commit Conventions — Aesthetic Accessory

Commit messages in this repository should read like clear notes written by a developer who just finished the change.

## Guidelines

1. **Be direct and specific:** Say what actually changed (`Add division column to saved customer addresses`, `Scroll checkout notice into view when sandbox secrets are missing`).
2. **Use imperative mood:** Start with a verb (`Add`, `Build`, `Fix`, `Connect`, `Wire`, `Grant`, `Set up`, `Update`).
3. **Keep subjects concise:** Aim for ~50–72 characters with no trailing period.
4. **Explain *why* in a body when non-obvious:** Use a short body paragraph for security fixes, race-condition locks, or non-obvious database constraints.
5. **One logical change per commit:** Keep database migrations, services, UI pages, and documentation cleanly separated so diffs are easy to review or revert.
6. **Avoid vague filler:** Skip generic phrasing such as "comprehensive implementation", "various updates", or "enhance architecture".
7. **Never commit secrets or build output:** Always verify `git diff --cached --name-only` contains no `.env.local`, private keys, `dist/`, or `node_modules/`.

## Examples Used in This Repository

```text
Set up Vite, TypeScript, Tailwind, and linting config
Add scrolling marquee to the header announcement bar
Add division column to saved customer addresses
Add cart stock validation trigger and wishlist privacy fixes
Add coupon checks and atomic place_order RPC
Connect checkout, order retry, and return pages to payment gateways
Grant SELECT on new payment columns and revoke anon privileges
Add luxury gemstone splash screen and callback route bypass
```

## Multi-Line Example (Bug Fix With Context)

```text
Grant SELECT on new payment columns and revoke anon privileges

PostgreSQL did not auto-grant SELECT to authenticated on columns added in
000012 because payments uses column-level grants to hide gateway_response.

Explicitly grant SELECT on the eight non-secret columns and block anon on
payment_webhook_events and refunds.
```
