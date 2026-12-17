# Kenan Portfolio — Design System & Style Reference

> Interactive developer portfolio with gamified aesthetics. A dark forest canvas where Lime Pulse accents signal action, Forest Depths provides depth, and Snow White surfaces breathe clarity.

**Themes:** `light` (default) | `dark` | `forest`

---

## 1. Color Palette

### Forest Color System

| Token | Value | CSS Variable | Role |
| :--- | :--- | :--- | :--- |
| Forest Depths | `#1c3a13` | `--color-forest-depths` | Primary brand — Forest theme background, near-black ink |
| Lime Pulse | `#d3fa99` | `--color-lime-pulse` | Glowing primary accent — filled CTAs, active indicators, ring |
| Sage Moss | `#757c5d` | `--color-sage-moss` | Muted accent — subdued labels, variant elements |
| Olive Gold | `#9f995b` | `--color-olive-gold` | Yellow-green wash — decorative bands, soft emphasis |
| Eucalyptus | `#698e79` | `--color-eucalyptus` | Cooler green-blue accent — `--accent` in Forest theme |
| Snow White | `#fcfcf7` | `--color-snow-white` | Page canvas / foreground text in Forest — warm off-white |
| Warm Stone | `#eeeee9` | `--color-warm-stone` | Secondary surface — alternating panels, subtle separators |
| Frosted Glass | `#c4c7c4` | `--color-frosted-glass` | Translucent overlay — `backdrop-filter: blur` surfaces |
| Ash | `#b3b3b3` | `--color-ash` | Disabled states, muted borders |
| Pewter | `#666666` | `--color-pewter` | Secondary body text, captions |
| Ink | `#000000` | `--color-ink` | Max contrast text on light sections (use sparingly) |

> **In Light/Dark mode**: primary accent remains **yellow** (`#fbe400` / `--primary: 45 92% 47%`).  
> **In Forest mode**: primary switches to **Lime Pulse** (`#d3fa99`), background to **Forest Depths** (`#1c3a13`).

### Theme CSS Variable Mapping

| Token | Light | Dark | Forest |
| :--- | :--- | :--- | :--- |
| `--background` | white | near-black blue | Forest Depths |
| `--foreground` | dark text | light text | Snow White |
| `--primary` | Yellow (`#fbe400`) | Yellow (`#fbe400`) | Lime Pulse (`#d3fa99`) |
| `--primary-foreground` | dark | dark | Forest Depths |
| `--card` | white | near-black | deeper Forest Depths |
| `--muted` | light gray | dark gray | dark forest green |
| `--accent` | light gray | dark gray | Eucalyptus |
| `--border` | soft gray | dark gray | forest hairline |
| `--ring` | dark | light | Lime Pulse |

---

## 2. Typography

- **Font Family**: `Inter` — the ONLY permitted font, loaded via `next/font/google`
- **No extra fonts** — do NOT add additional font families

### Scale
| Role | Size | Weight | Notes |
| :--- | :--- | :--- | :--- |
| Hero | `text-4xl` – `text-5xl` | `700` | Page title, H1 |
| Section Heading | `text-xl` – `text-2xl` | `600` | H2 |
| Card Title | `text-base` – `text-lg` | `500`–`600` | H3 |
| Body | `text-sm` – `text-base` | `400` | Default |
| Caption / Label | `text-xs` | `400`–`500` | Tags, metadata |

---

## 3. Spacing & Layout

- **Border Radius**: `rounded-lg` (cards) · `rounded-xl` (panels) · `rounded-full` (avatars & pills only)
- **Card Padding**: `p-4` minimum
- **Section Gap**: `gap-6` – `gap-8`
- **Layout**: sidebar (left, `1/5` width) + main content (right, `4/5` width)

---

## 4. Elevation & Depth

> **NO drop shadows** on UI cards, buttons, or panels. Elevation is communicated through border contrast only.

- ✅ Use `border border-border` to separate surfaces
- ✅ Use subtle `bg-secondary` or `bg-card` stacking for card-on-background contrast
- ❌ **Never** use `shadow-sm`, `shadow-md`, `shadow-lg`, `shadow-xl`, `shadow-2xl` on standard UI cards/containers

---

## 5. Component Patterns

### Theme Toggle (Pill Segmented Control)
- **Container**: pill `rounded-full`, `bg-secondary`, `border border-border`, `p-1`
- **Items**: 3 options — Sun (Light), Moon (Dark), Leaf (Forest)
- **Active indicator**: `motion.div` with `bg-primary`, spring animation
- **Tooltip**: `z-[10000]`, `absolute`, `bottom-full`, arrow indicator
- **Mobile**: pill hidden in Header — shown inside mobile menu (`isOpen`)

### Locale Toggle (`IntlToggle`)
- **Desktop**: pill with locale label/flag, spring slide animation
- **Mobile**: single icon button (cycles to next locale on tap)

### Tooltip
- Always `z-[10000]` — must sit above all UI layers
- `pointer-events-none` — never blocks clicks
- Centered with `left-1/2 -translate-x-1/2`

### Cards
- `bg-card border border-border rounded-lg` — no shadows
- Hover: `hover:border-primary/50 transition-colors duration-300`

### Buttons & Badges
- Primary: `bg-primary text-primary-foreground`
- Ghost: `border border-border hover:bg-secondary`
- Tag/Badge: `bg-secondary text-muted-foreground border border-border rounded-full text-xs`

---

## 6. Animation & Sound Principles

- **Micro-animations**: `framer-motion` spring for interactive elements (`whileHover={{ scale: 1.05 }}` / `whileTap={{ scale: 0.95 }}`)
- **List Stagger**: keep item stagger fast and bounded (`Math.min(index * 0.03, 0.24)`) so lists with 10+ items never feel delayed
- **Scroll Reveal (`AOS`)**: `once: true`, `duration: 600`
- **Interactive Click Feedback (`ThemeMagicClick`)**: uses a single shared `AudioContext` (lazy-loaded client-side, respects `prefers-reduced-motion` for particle visuals, balanced volume across Light, Dark, and Forest themes)
- **No** looping background animations on `<body>`

---

## 7. Rules & Anti-Patterns

| ❌ Avoid | ✅ Use instead |
| :--- | :--- |
| `shadow-sm`, `shadow-lg`, `shadow-xl` | `border border-border` |
| Hardcoded hex colors in UI components | CSS Variables via Tailwind tokens |
| `import Link from "next/link"` for internal pages | `import { Link } from "@/i18n/navigation"` |
| Raw unoptimized Cloudinary URLs | `<Image>` with `optimizeCloudinaryUrl` (`f_auto,q_auto`) |
| Non-Inter fonts | `Inter` only |
| `rounded-full` on non-avatar/non-pill elements | `rounded-lg` or `rounded-xl` |
| Inline `style={{ color: '#...' }}` for UI | `text-primary`, `text-muted-foreground`, etc. |
| Brand icon colors (Docker blue, Grafana orange, etc.) | Allowed exception — tech stack icon colors (`stacks.tsx`) |
