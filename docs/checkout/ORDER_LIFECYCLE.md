# Order Lifecycle & Inventory State Machine — Aesthetic Accessory

## Order Numbers
Generated automatically by `trg_orders_generate_number` (`public.generate_order_number()`):
- Format: `AA-YYYYMMDD-00001` (date computed in `Asia/Dhaka` timezone using `public.order_number_seq`).

## Valid Status Transitions (`admin_update_order_status`)
```text
pending          → confirmed | processing | cancelled
confirmed        → processing | packed | cancelled
processing       → packed | shipped | cancelled
packed           → shipped | out_for_delivery | cancelled
shipped          → out_for_delivery | delivered | returned
out_for_delivery → delivered | returned
delivered        → returned
cancelled        → (terminal)
returned         → (terminal)
```

## Customer Self-Service Cancellation (`cancel_own_order`)
- Permitted **only** while `order_status IN ('pending', 'confirmed')` and `orders.user_id = auth.uid()`.
- Releases reserved stock (`release_inventory_item`) once (`inventory_released = true`).
- Removes the order's `coupon_redemptions` row and decrements `coupons.used_count` cleanly.
- Logs `'Cancelled by customer: <reason>'` into `order_status_history`.

## Atomic Inventory Lifecycle Flags
Every order tracks two idempotent flags (`orders.inventory_committed`, `orders.inventory_released`):
1. **At `place_order`:** Locks `inventory` rows `FOR UPDATE` in deterministic `(product_id, variant_id NULLS FIRST)` order, verifies `(stock_quantity - reserved_quantity) >= quantity`, calls `reserve_inventory_item()` (`reserved_quantity += qty`, logs `'reservation'` in `inventory_transactions`).
2. **At first transition into `shipped` / `out_for_delivery` / `delivered`:** Calls `commit_inventory_sale(..., p_from_reserved => true)` (`stock_quantity -= qty`, `reserved_quantity -= qty`, logs `'sale'`), sets `inventory_committed = true`.
3. **At cancellation prior to commit (`pending`..`packed` → `cancelled`):** Calls `release_inventory_item()` (`reserved_quantity -= qty`, logs `'release'`), sets `inventory_released = true`, and restores coupon usage.
4. **Post-shipment returns (`returned`):** Intentionally does **not** blindly restock damaged/returned goods without manual inspection.

## Audit & Notifications
- `trg_orders_log_status` records every status change in `public.order_status_history`, reading `current_setting('app.order_status_note', true)` for customer-visible notes.
- Staff-only comments live in `public.order_internal_notes` (isolated from customer reads via RLS).
- In-app customer notifications are written to `public.notifications` (`type = 'order'`, `action_url = '/account/orders/<id>'`).
