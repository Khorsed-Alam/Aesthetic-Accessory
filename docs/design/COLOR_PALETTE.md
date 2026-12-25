# Color Palette & Design Tokens — Aesthetic Accessory

All color tokens are extracted verbatim from `aesthetic_accessory_design_system.md` and confirmed identical across all 49 Stitch `code.html` exports.

---

## 1. Brand Core Palette

| Token Name | CSS Variable | Hex | Usage |
| --- | --- | --- | --- |
| Soft Blush Pink | `--color-soft-blush-pink` | `#F8D7E3` | Announcement bar, primary containers, soft accents |
| Light Pink | `--color-light-pink` | `#FCEAF0` | Tonal section bands, image frames, hover surfaces |
| Rose Pink | `--color-rose-pink` | `#D96C91` | Brand accents, primary button hover, focus ring |
| Rose Gold | `--color-rose-gold` | `#C58B85` | Delicate borders on hover, star ratings, metallic accents |
| Warm White | `--color-warm-white` | `#FFFAFC` | Primary page canvas (`surface`) |
| Dark Charcoal | `--color-dark-charcoal` | `#352B30` | Headings, body text, high-contrast UI copy |
| Muted Gray | `--color-muted-gray` | `#82777D` | Outlines, muted icons, helper copy |

## 2. Accessible Semantic & Material-Role Tokens

| Token Name | CSS Variable | Hex | Role |
| --- | --- | --- | --- |
| Primary (Deep Rose) | `--color-primary` | `#9D3C60` | Primary buttons, active nav, prices (WCAG AA with white text) |
| On Primary | `--color-on-primary` | `#FFFFFF` | Text/icons on Primary buttons |
| Primary Container | `--color-primary-container` | `#F8D7E3` | Secondary/CTA pill backgrounds, badges |
| On Primary Container | `--color-on-primary-container` | `#352B30` | Text on Primary Container |
| Secondary | `--color-secondary` | `#83514C` | Eyebrow labels, warm rose-brown accents |
| On Secondary | `--color-on-secondary` | `#FFFFFF` | Text on Secondary |
| Secondary Container | `--color-secondary-container` | `#FCEAF0` | Soft rose-cream highlight surfaces |
| On Secondary Container | `--color-on-secondary-container` | `#352B30` | Text on Secondary Container |
| Surface | `--color-surface` | `#FFFAFC` | Default page background |
| Surface Bright | `--color-surface-bright` | `#FFFFFF` | Cards, sticky header, footer, inputs |
| Surface Container Low | `--color-surface-container-low` | `#FCEAF0` | Alternating bands, newsletter, search bar panel |
| Surface Container | `--color-surface-container` | `#F8D7E3` | Emphasized blush container |
| Surface Variant | `--color-surface-variant` | `#EFDEE5` | Disabled / skeleton / neutral track |
| On Surface | `--color-on-surface` | `#352B30` | Primary text |
| On Surface Variant | `--color-on-surface-variant` | `#675B61` | Secondary readable text, placeholders |
| Outline | `--color-outline` | `#82777D` | Form control borders |
| Outline Variant | `--color-outline-variant` | `#DAC0C6` | Card borders, hairlines, dividers |
| Error | `--color-error` | `#BA1A1A` | Form errors, destructive actions |
| On Error | `--color-on-error` | `#FFFFFF` | Text on Error |
| Success | `--color-success` | `#176D28` | Confirmation messages, in-stock indicators |
| On Success | `--color-on-success` | `#FFFFFF` | Text on Success |
| Warning *(extended)* | `--color-warning` | `#9A5B13` | Low-stock & pending verification cues |
| Warning Surface *(extended)* | `--color-warning-container` | `#FEF3E6` | Soft background for warning badges |

> **Note:** `warning` is not defined in the Stitch YAML; `#9A5B13` / `#FEF3E6` was added as an accessible warm-amber semantic pair for low-stock and pending-payment states.

## 3. Elevation, Radius & Motion Tokens

- **Ambient shadow:** `--shadow-ambient: 0 8px 24px -6px rgba(53, 43, 48, 0.06)`
- **Border radius:** `sm` `6px`, `DEFAULT` `10px`, `md` `12px`, `lg` `16px`, `xl` `24px`, `full` `9999px`
- **Motion:**
  - `state-change`: `150ms ease-out`
  - `surface-enter`: `240ms cubic-bezier(0.2, 0, 0, 1)`
  - `surface-exit`: `160ms cubic-bezier(0.3, 0, 1, 1)`

All tokens are centralized in `src/styles/globals.css` and mapped to Tailwind v4 utilities via `@theme inline`.
