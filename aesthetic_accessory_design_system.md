---
name: "Aesthetic Accessory — Design System"
description: "Soft pinkish, editorial boutique design system for Aesthetic Accessory, balancing feminine jewelry elegance with warm, trustworthy family appeal."
---

## Overview

Aesthetic Accessory is a modern fashion and accessories boutique for women, young girls, and parents shopping for children's accessories. Guided by the tagline *"Little Charms, Endless Elegance."* the interface blends the refined restraint of a fine jewelry atelier with the approachable warmth of a family-friendly storefront.

The design style pairs **editorial minimalism** with **tactile warmth**: generous Warm White breathing room, Soft Blush Pink and Light Pink tonal surfaces, subtle Rose Gold accents, and crisp Dark Charcoal serif headings. Excessive pink backgrounds, flashy gradients, and cluttered template chrome are strictly avoided.

## Colors

The palette preserves Aesthetic Accessory's signature soft pink and rose-gold identity while pairing interactive and text roles with accessible contrast. Warm White (`#FFFAFC`) and pure white serve as primary canvases; Soft Blush Pink (`#F8D7E3`) and Light Pink (`#FCEAF0`) highlight featured bands, cards, and announcement bars; Rose Gold (`#C58B85`) provides delicate metallic accents; and Deep Rose (`#9D3C60`) anchors primary actions with WCAG AA contrast against white text.

```yaml
colors:
  soft-blush-pink: "#F8D7E3"
  light-pink: "#FCEAF0"
  rose-pink: "#D96C91"
  rose-gold: "#C58B85"
  warm-white: "#FFFAFC"
  dark-charcoal: "#352B30"
  muted-gray: "#82777D"
  primary: "#9D3C60"
  on-primary: "#FFFFFF"
  primary-container: "#F8D7E3"
  on-primary-container: "#352B30"
  secondary: "#83514C"
  on-secondary: "#FFFFFF"
  secondary-container: "#FCEAF0"
  on-secondary-container: "#352B30"
  surface: "#FFFAFC"
  on-surface: "#352B30"
  surface-bright: "#FFFFFF"
  surface-container-low: "#FCEAF0"
  surface-container: "#F8D7E3"
  surface-variant: "#EFDEE5"
  on-surface-variant: "#675B61"
  outline: "#82777D"
  outline-variant: "#DAC0C6"
  error: "#BA1A1A"
  on-error: "#FFFFFF"
  success: "#176D28"
  on-success: "#FFFFFF"
```

## Typography

A classic editorial pairing of **Playfair Display** for expressive, boutique serif headlines and **Poppins** for clean, friendly geometric sans-serif body and UI copy, supported by **Source Code Pro** for tabular prices, order codes, and SKU metadata.

```yaml
typography:
  display-lg:
    fontFamily: "Playfair Display"
    fontSize: 52px
    fontWeight: 600
    lineHeight: 60px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Playfair Display"
    fontSize: 32px
    fontWeight: 600
    lineHeight: 38px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Playfair Display"
    fontSize: 36px
    fontWeight: 600
    lineHeight: 44px
    letterSpacing: -0.25px
  headline-lg-mobile:
    fontFamily: "Playfair Display"
    fontSize: 28px
    fontWeight: 600
    lineHeight: 34px
    letterSpacing: 0px
  headline-md:
    fontFamily: "Playfair Display"
    fontSize: 28px
    fontWeight: 500
    lineHeight: 36px
    letterSpacing: 0px
  headline-sm:
    fontFamily: "Playfair Display"
    fontSize: 22px
    fontWeight: 500
    lineHeight: 28px
    letterSpacing: 0px
  title-lg:
    fontFamily: "Poppins"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: 0px
  title-md:
    fontFamily: "Poppins"
    fontSize: 16px
    fontWeight: 500
    lineHeight: 24px
    letterSpacing: 0.1px
  body-lg:
    fontFamily: "Poppins"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 26px
    letterSpacing: 0px
  body-md:
    fontFamily: "Poppins"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 22px
    letterSpacing: 0.1px
  label-lg:
    fontFamily: "Poppins"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0.2px
  label-md:
    fontFamily: "Poppins"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.3px
  label-sm:
    fontFamily: "Poppins"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 14px
    letterSpacing: 0.4px
  mono-md:
    fontFamily: "Source Code Pro"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0px
```

## Layout & Spacing

Desktop layouts use a centered max-width container (`1280px`) with generous horizontal page margins and a 12-column responsive grid. Tablet collapses 4-column product grids to 2 or 3 columns; mobile (`390px`) uses a single-column hero, compact sticky header with drawer trigger, and a 2-column product grid. A strict `4px` / `8px` spacing scale governs internal component padding and section rhythm.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section-sm: 48px
  section-lg: 72px
  page-margin: 24px
```

## Elevation & Depth

Depth is communicated primarily through **tonal surface layering** (`surface` -> `surface-container-low` -> `surface-container`) and subtle `1px` `outline-variant` borders. Product cards and sticky headers use ultra-soft, rose-tinted ambient shadows (`0 8px 24px -6px rgba(53, 43, 48, 0.06)`) rather than heavy drop shadows.

## Shapes

Soft, approachable rounded corners unify the boutique aesthetic: pill-shaped (`full`) buttons and badges for feminine softness, paired with `md` (`12px`) and `lg` (`16px`) corners on product cards, category tiles, and promotional containers.

```yaml
rounded:
  sm: 6px
  DEFAULT: 10px
  md: 12px
  lg: 16px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Interactions feel delicate and poised—never bouncy or flashy. Hover states on product imagery, wishlist hearts, and buttons transition smoothly without shifting layout geometry.

```yaml
motion:
  state-change:
    duration: 150ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 240ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 160ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone of voice:** Warm, refined, and reassuring. Speak clearly to women shopping for everyday elegance and parents choosing safe, joyful pieces for children.
- **Capitalisation:** Title Case for primary navigation, section headings, and collection titles; sentence case for descriptions, testimonials, and form helpers.
- **Button and action labels:** Action-oriented and clear (`Shop Women`, `Shop Kids`, `Add to Cart`, `Explore Collection`, `Subscribe`).
- **Currency & numbers:** Format prices cleanly with `tabular-nums` in Bangladeshi Taka (`৳850`, `৳1,250`) to match the local checkout experience (Cash on Delivery, bKash, Nagad).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Searchbar** → `@components/searchbar.html` — `searchbar-standard`, `searchbar-with-suggestions`
