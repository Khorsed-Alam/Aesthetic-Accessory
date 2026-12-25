# Typography System — Aesthetic Accessory

All font families, sizes, weights, line heights, and letter spacing are extracted directly from the 49 Google Stitch HTML exports and `aesthetic_accessory_design_system.md`.

---

## 1. Loaded Web Fonts

Loaded in `index.html` from Google Fonts (exact match to Stitch):

- **Display / Headings:** `Playfair Display` (`ital,wght@0,500;0,600;1,500`)
- **Title / Body / UI Labels:** `Poppins` (`wght@400;500;600`)
- **Prices / Order Numbers / SKUs:** `Source Code Pro` (`wght@500`) — paired with `tabular-nums`
- **Bangla fallback:** System Bangla font stack (`'Hind Siliguri'`, `'Noto Sans Bengali'`, `sans-serif`) included after `Poppins` so `ছোটদের হাসি, বড়দের আস্থা।` renders cleanly even without extra font download.

> **Icon Font Difference:** Stitch HTML references `Material Symbols Outlined` (`wght 300`). The React codebase uses `lucide-react` (`strokeWidth={1.5}`) per the project architecture stack for tree-shaking, accessibility, and zero icon-font flash.

---

## 2. Type Scale

| Token | Font Family | Size | Line Height | Weight | Letter Spacing | Usage |
| --- | --- | ---: | ---: | ---: | ---: | --- |
| `display-lg` | Playfair Display | `52px` | `60px` | `600` | `-0.5px` | Desktop hero headline |
| `display-lg-mobile` | Playfair Display | `32px` | `38px` | `600` | `-0.25px` | Mobile hero headline |
| `headline-lg` | Playfair Display | `36px` | `44px` | `600` | `-0.25px` | Desktop section heading |
| `headline-lg-mobile` | Playfair Display | `28px` | `34px` | `600` | `0px` | Mobile section heading |
| `headline-md` | Playfair Display | `28px` | `36px` | `500` | `0px` | Page title / sub-hero |
| `headline-sm` | Playfair Display | `22px` | `28px` | `500` | `0px` | Footer brand, modal/panel title |
| `title-lg` | Poppins | `18px` | `26px` | `600` | `0px` | Header brand / subsection title |
| `title-md` | Poppins | `16px` | `24px` | `500` | `0.1px` | Card titles, footer column headings |
| `body-lg` | Poppins | `16px` | `26px` | `400` | `0px` | Hero / intro paragraphs |
| `body-md` | Poppins | `14px` | `22px` | `400` | `0.1px` | Default body copy, form values |
| `label-lg` | Poppins | `14px` | `20px` | `500` | `0.2px` | Primary nav, buttons |
| `label-md` | Poppins | `12px` | `16px` | `500` | `0.3px` | Eyebrows, announcement bar, helpers |
| `label-sm` | Poppins | `12px` | `14px` | `500` | `0.4px` | Badges, counters, status pills |
| `mono-md` | Source Code Pro | `14px` | `20px` | `500` | `0px` | Prices (`৳890`), SKUs, order numbers |

## 3. Currency & Numbers Convention

- Always format Bangladeshi Taka with `tabular-nums` using `formatPrice()` (`৳850`, `৳1,250`).
- Use `Source Code Pro` (`font-mono`) for prices, order numbers (`AA-20261225-00001`), and SKUs.
