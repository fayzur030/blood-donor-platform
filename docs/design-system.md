# Blood Donation Platform — Complete Design System Proposal

**Status:** Proposal only. No application source, pages, components, packages, or backend files have been changed.  
**Design system name:** **Circulation**  
**Product direction:** Modern, premium, professional SaaS with a distinctive blood-donation and healthcare identity.

---

## 1. Design Direction

### 1.1 Core idea

The platform should feel like a **calm, precise public-health product** — urgent enough to matter, composed enough to trust. The visual identity comes from the subject itself: circulation, connection, donation, care, and verified action.

The memorable motif is a **lifeline trace**: one continuous line whose rhythm changes, like a pulse or a route through a city. It can appear as:

- a subtle hero graphic,
- a chart baseline,
- a progress indicator,
- a section divider,
- an empty-state illustration.

Use it sparingly. One distinctive element is enough; the rest of the interface should stay quiet and disciplined.

### 1.2 Design principles

1. **Calm urgency.** Blood donation is time-sensitive, but the interface should not feel chaotic or alarmist. Red is an action and status color, not a background wash.
2. **Clinical warmth.** Precise spacing, clear labels, and accessible forms, softened by human photography, rounded surfaces, and a rose-tinted neutral base.
3. **One bold moment.** Each page gets one memorable visual or structural idea. Everything else supports it.
4. **Data with dignity.** Donor cards represent people, not inventory. Show only necessary, permission-safe information.
5. **Border-first, shadow-light.** Use borders, surface changes, and spacing for hierarchy. Shadows are reserved for floating or raised elements.
6. **Accessible by default.** Contrast, keyboard access, reduced motion, and semantic HTML are part of the design, not a later pass.
7. **Product, not template.** Avoid generic SaaS card grids, decorative gradients, all-caps eyebrow labels, and identical shadows on every surface.

### 1.3 Beginner-friendly rules

These are the rules a developer should remember first:

1. Use semantic tokens such as `bg-background`, `text-foreground`, `bg-primary`, `text-muted-foreground`, and `border-border`. Do not place raw hex values in components.
2. Use the existing shadcn/ui primitives before creating a custom control.
3. Keep product components outside `src/components/ui`; that folder is for primitives.
4. Use 4px spacing increments and an 8px visual rhythm.
5. Use one primary action per page.
6. Use explicit variants such as `DonorCard` and `RequestCard`; avoid adding many boolean props to one universal component.
7. Test every page at mobile, tablet, and desktop sizes, and in both light and dark themes.
8. Test keyboard navigation and visible focus before calling a component finished.
9. Do not add packages, tables, chart libraries, or theme tooling without approval.
10. When a design decision is unclear, prefer the simplest option that preserves clarity and accessibility.

### 1.4 What to avoid

- Literal blood-drop patterns, dripping graphics, or medical gore.
- Full-page red backgrounds or red gradients.
- A generic “big number + gradient accent” hero.
- Identical rounded cards with the same shadow on every section.
- All-caps labels, tracked-out eyebrows, or monospace labels used as decoration.
- 3D charts, decorative chart gradients, or invented dashboard metrics.
- Stock-photo handshakes, fake doctor poses, or generic hospital imagery.
- Pure black dark mode. Use a deep oxblood-ink instead.

---

## 2. Project Findings and Constraints

### 2.1 Existing frontend stack

- Next.js App Router `16.5.2`
- React `19.3.1`
- TypeScript with `@/*` mapped to `./src/*`
- Tailwind CSS `4.3.3`, CSS-first configuration
- shadcn/ui with `style: base-nova`, `baseColor: neutral`, `cssVariables: true`
- Base UI primitives and Lucide icons
- Existing UI primitives: `avatar`, `badge`, `button`, `card`, `dialog`, `dropdown-menu`, `input`, `label`, `select`, `separator`, `sheet`, `skeleton`

### 2.2 Existing theme state

`client/src/app/globals.css` currently contains the neutral shadcn token set:

- CSS variables under `:root` and `.dark`
- `@theme inline` mappings for shadcn tokens
- Geist Sans and Geist Mono
- Neutral surfaces, neutral chart colors, and a `0.625rem` base radius

This proposal keeps the shadcn token structure and replaces the neutral visual layer with the Circulation palette and typography. It does not change the current `components.json` style or Base UI foundation.

### 2.3 Installed Agent Skills

The following project-local skills are installed and were used for this proposal:

| Skill | Path |
|---|---|
| `frontend-design` | `.agents/skills/frontend-design` |
| `web-design-guidelines` | `.agents/skills/web-design-guidelines` |
| `vercel-composition-patterns` | `.agents/skills/vercel-composition-patterns` |

### 2.4 Current gaps and open decisions

- `next-themes` is **not installed yet**. It is part of the approved future theme approach, but no package is added in this phase.
- No custom brand palette or brand-level tokens exist yet.
- No display typeface is installed yet; Geist is currently used for everything.
- `table` is not installed in `src/components/ui`. Table design is specified here, but adding the primitive requires approval.
- No chart library is installed. Chart design is specified, but chart metrics remain open in `OQ-006`.
- Featured-section content, Contact Us content, currency, and blood-group/district lists remain open product decisions.

### 2.5 Product surfaces in scope

- Public: home, donor search, pending donation requests, request details, funding, login, registration.
- Donor dashboard: home, profile, my requests, create request.
- Volunteer dashboard: home, profile, all requests with status actions, total funding.
- Admin dashboard: home, profile, all users, all requests, totals, charts after metrics are clarified.
- Shared: navbar, footer, dashboard shell, chatbot panel, forms, cards, dialogs, tables, loading/empty/error states.

---

## 3. Visual Identity

### 3.1 Brand character

- **Trustworthy**, not corporate.
- **Human**, not sentimental.
- **Precise**, not clinical-cold.
- **Premium**, not luxurious for its own sake.
- **Local and civic**, not a generic global SaaS template.

### 3.2 Signature elements

- **Lifeline trace:** a thin continuous line used as the brand motif.
- **Blood group matrix:** an 8-option grid (`A+`, `A−`, `B+`, `B−`, `AB+`, `AB−`, `O+`, `O−`) used in search and as a hero visual. This is functional, distinctive, and specific to the product.
- **Status rail:** a narrow colored edge on request cards, paired with a text label and icon.
- **Donor portrait treatment:** natural, respectful portraits with a soft rose-tinted background, not clinical cutouts.
- **Tabular numerals:** used for metrics, dates, funding amounts, and table numbers.

### 3.3 Brand mark direction

The working mark should be a simple wordmark plus a small **lifeline glyph** — a line that rises, dips, and continues. Avoid a literal blood drop as the primary mark. The mark should work in one color and at small sizes.

### 3.4 Imagery and iconography

- Use documentary-style photography of diverse donors, volunteers, and community settings.
- Avoid gore, needles in close-up, staged handshakes, and generic hospital corridors.
- Icons: Lucide, 1.5px stroke, 16/20/24px sizes. Use filled icons only for status or emphasis.
- Decorative icons must be hidden from assistive technology.

---

## 4. Color System

### 4.1 Color strategy

- **Hemoglobin red** is the primary action and brand color.
- **Plasma teal** is the secondary action, verified-state, and chatbot color.
- **Platelet amber** is for pending states and cautious emphasis.
- **Oxygen blue** is for inprogress states and selected data series.
- **Vital green** is for completed or verified outcomes.
- **Ink** is a deep plum-black for text, not pure black.
- **Porcelain** is a rose-tinted off-white background, not a warm cream.
- **Rosewash** and **Mist** provide quiet surface variation.

### 4.2 Primary palette

| Token | Hex | Use |
|---|---|---|
| `--brand-hemoglobin-700` | `#7E1220` | Primary hover/pressed |
| `--brand-hemoglobin-600` | `#A61B2B` | Primary brand and primary action |
| `--brand-hemoglobin-500` | `#C43A4A` | Dark-mode primary, accents |

### 4.3 Secondary palette

| Token | Hex | Use |
|---|---|---|
| `--brand-plasma-700` | `#085454` | Secondary hover/pressed |
| `--brand-plasma-600` | `#0B6B6B` | Secondary action, verified, chatbot |
| `--brand-oxygen-600` | `#1D5F8A` | inprogress, data series |

### 4.4 Supporting and semantic palette

| Token | Hex | Use |
|---|---|---|
| `--brand-platelet-600` | `#A16207` | Pending, warning |
| `--brand-vital-600` | `#2F6B4F` | Done, success |
| `--brand-ink-900` | `#241B1E` | Primary text |
| `--brand-ink-700` | `#4A3D42` | Secondary text |
| `--brand-ink-500` | `#6F6467` | Muted text |
| `--brand-porcelain-50` | `#FAF8F8` | Page background |
| `--brand-rosewash-100` | `#F6E9EB` | Selected/soft accent surface |
| `--brand-mist-100` | `#EEF2F1` | Muted surface |
| `--brand-border-200` | `#E4DDDF` | Borders and dividers |
| `--brand-white` | `#FFFFFF` | Cards, popovers, contrast surfaces |

Implementation note: convert these to OKLCH values when applying the system, to match the existing CSS convention. Hex values are provided for design review and contrast checking.

### 4.5 Light and dark semantic tokens

These map onto the existing shadcn token names so components continue to use standard utilities such as `bg-background`, `text-foreground`, `bg-primary`, and `border-border`.

| Token | Purpose | Light | Dark |
|---|---|---|---|
| `--background` | Page background | `#FAF8F8` | `#140F11` |
| `--foreground` | Primary text | `#241B1E` | `#F7F1F2` |
| `--card` | Card surface | `#FFFFFF` | `#1D1518` |
| `--card-foreground` | Card text | `#241B1E` | `#F7F1F2` |
| `--popover` | Popover surface | `#FFFFFF` | `#241A1E` |
| `--popover-foreground` | Popover text | `#241B1E` | `#F7F1F2` |
| `--primary` | Main action | `#A61B2B` | `#F06A75` |
| `--primary-foreground` | Text on primary | `#FFFFFF` | `#2A0A10` |
| `--secondary` | Secondary action | `#0B6B6B` | `#134B4B` |
| `--secondary-foreground` | Text on secondary | `#FFFFFF` | `#D8F3F0` |
| `--muted` | Quiet surface | `#EEF2F1` | `#2A2024` |
| `--muted-foreground` | Muted text | `#6F6467` | `#B9ADB1` |
| `--accent` | Soft brand accent | `#F6E9EB` | `#3A1E25` |
| `--accent-foreground` | Text on accent | `#7E1220` | `#FFD9DE` |
| `--destructive` | Destructive action | `#B4233A` | `#FF7A86` |
| `--destructive-foreground` | Text on destructive | `#FFFFFF` | `#2A0A10` |
| `--border` | Borders | `#E4DDDF` | `#3A2E33` |
| `--input` | Input borders | `#E4DDDF` | `#3A2E33` |
| `--ring` | Focus ring | `#A61B2B` | `#F06A75` |
| `--chart-1` | Data series 1 | `#A61B2B` | `#F06A75` |
| `--chart-2` | Data series 2 | `#0B6B6B` | `#5CC7C2` |
| `--chart-3` | Data series 3 | `#A16207` | `#E3B341` |
| `--chart-4` | Data series 4 | `#1D5F8A` | `#7FB3E0` |
| `--chart-5` | Data series 5 | `#6F6467` | `#B9ADB1` |
| `--sidebar` | Dashboard sidebar | `#F5F0F1` | `#1A1215` |
| `--sidebar-foreground` | Sidebar text | `#241B1E` | `#F7F1F2` |
| `--sidebar-primary` | Sidebar active | `#A61B2B` | `#F06A75` |
| `--sidebar-primary-foreground` | Text on active | `#FFFFFF` | `#2A0A10` |
| `--sidebar-accent` | Sidebar hover | `#F6E9EB` | `#3A1E25` |
| `--sidebar-accent-foreground` | Sidebar hover text | `#7E1220` | `#FFD9DE` |
| `--sidebar-border` | Sidebar border | `#E4DDDF` | `#3A2E33` |
| `--sidebar-ring` | Sidebar focus | `#A61B2B` | `#F06A75` |
| `--radius` | Base radius | `0.75rem` | `0.75rem` |

### 4.6 Status tokens

Status must never be communicated by color alone. Pair every status with a text label and, where useful, an icon or pattern.

Light theme:

| Status | Foreground | Background | Border |
|---|---|---|---|
| Pending | `#8A5A00` | `#FFF4D6` | `#F0D48A` |
| inprogress | `#1D5F8A` | `#E8F2F8` | `#B7D4E7` |
| Done | `#2F6B4F` | `#E8F3EC` | `#B9DCC6` |
| Canceled | `#6F6467` | `#F2EFF0` | `#D9D2D4` |
| Blocked | `#A61B2B` | `#FBE9EC` | `#F0B8C0` |

Dark theme:

| Status | Foreground | Background | Border |
|---|---|---|---|
| Pending | `#F5C451` | `#3A2A10` | `#6B4E1C` |
| inprogress | `#8CC7F0` | `#102A3A` | `#2B5875` |
| Done | `#8ED3A8` | `#10291C` | `#2E5A40` |
| Canceled | `#C9BEC2` | `#2A2024` | `#4A3D42` |
| Blocked | `#FF9AA5` | `#3A1218` | `#6E2630` |

Suggested token names:

```text
--status-pending-fg
--status-pending-bg
--status-pending-border
--status-inprogress-fg
--status-inprogress-bg
--status-inprogress-border
--status-done-fg
--status-done-bg
--status-done-border
--status-canceled-fg
--status-canceled-bg
--status-canceled-border
--status-blocked-fg
--status-blocked-bg
--status-blocked-border
```

### 4.7 Color usage rules

- Use `--primary` for the main action on a view: Donate, Create Request, Confirm Donation, Give Fund.
- Use `--secondary` for Search Donors, secondary navigation, verified states, and chatbot accents.
- Use status colors only inside status badges, status rails, alerts, and chart series.
- Do not use red as a large section background.
- Do not use gradients as decoration. A single subtle radial glow behind the hero motif is acceptable; multiple gradient washes are not.
- Keep one primary CTA per view. Secondary actions must not compete visually.
- Use `--foreground`, `--muted-foreground`, and `--border` for most hierarchy instead of adding new colors.
- All components consume semantic tokens, never raw brand hex values.

### 4.8 Contrast targets

- Body text: at least 4.5:1.
- Large text and UI boundaries: at least 3:1.
- Focus indicators: at least 3:1 against adjacent colors.
- Verify every foreground/background pair with contrast tooling before implementation.
- Dark mode must set `color-scheme: dark` on the document and use a theme-color that matches the page background.

---

## 5. Typography System

### 5.1 Typefaces

| Role | Typeface | Notes |
|---|---|---|
| Display | **Instrument Serif** (proposed) | Public hero and major marketing section headings only. Load with `next/font/google`; no package install required. |
| UI/body | **Geist Sans** | Already installed. Used for all product UI, dashboard headings, forms, navigation, and body copy. |
| Data/code | **Geist Mono** | Already installed. Used only for actual codes, IDs, and blood-group notation where useful — not as decorative labels. |

If Instrument Serif is not approved, use **Newsreader** as the fallback display face. Do not introduce a third family.

### 5.2 Type scale

| Token | Size / line height | Weight | Use |
|---|---|---|---|
| `display-xl` | `clamp(3rem, 6vw, 5rem)` / `1.02` | 400 | Public home hero only |
| `display-lg` | `clamp(2.5rem, 4.5vw, 4rem)` / `1.05` | 400 | Major public section headings |
| `h1` | `2.25rem` / `2.75rem` | 600 | Dashboard page title, public page title |
| `h2` | `1.875rem` / `2.375rem` | 600 | Section title |
| `h3` | `1.5rem` / `2rem` | 600 | Card group title, dialog title |
| `h4` | `1.25rem` / `1.75rem` | 600 | Card title, form section title |
| `body-lg` | `1.125rem` / `1.75rem` | 400 | Hero supporting copy, lead paragraphs |
| `body` | `1rem` / `1.625rem` | 400 | Default body |
| `body-sm` | `0.875rem` / `1.375rem` | 400 | Secondary UI text |
| `label` | `0.875rem` / `1.25rem` | 500 | Form labels, buttons, navigation |
| `caption` | `0.75rem` / `1.125rem` | 500 | Metadata, helper text |
| `metric` | `clamp(2rem, 4vw, 3.25rem)` / `1` | 600 | Dashboard totals, stat cards |

### 5.3 Typography rules

- Use **Title Case** for page headings and button labels; use sentence case for descriptions, helper text, and empty states.
- Do not use all-caps labels or tracked-out eyebrow text.
- Do not accent a single word in a headline with italic, bold, or a different color.
- Set `text-wrap: balance` on headings and `text-wrap: pretty` on body copy.
- Keep body line length between 65 and 75 characters. Dashboard copy should stay around 60–70 characters.
- Use `font-variant-numeric: tabular-nums` for metrics, dates, amounts, and table columns.
- Use the true minus sign in blood groups: `A−`, `B−`, `AB−`, `O−`. Provide screen-reader labels such as “A negative.”
- Use curly quotes and the ellipsis character (`…`) in UI copy.
- Loading copy ends with an ellipsis: “Loading…”, “Saving…”, “Searching…”.
- Avoid `transition: all`; list properties explicitly.

### 5.4 Font loading

- Keep Geist as the current fallback.
- Add Instrument Serif later through `next/font/google` with `display: swap`.
- Expose tokens as `--font-display` and `--font-sans`; map them through `@theme inline`.
- Use `font-display` only on public marketing surfaces. Product headings stay in Geist for clarity and consistency.

---

## 6. Spacing and Layout Guidelines

### 6.1 Spacing scale

Use a 4px base unit with an 8px visual rhythm.

| Token | Value | Typical use |
|---|---|---|
| `space-1` | `4px` | Icon gap, tight inline spacing |
| `space-2` | `8px` | Label-to-control gap |
| `space-3` | `12px` | Compact stack |
| `space-4` | `16px` | Default control gap |
| `space-5` | `20px` | Card inner spacing on mobile |
| `space-6` | `24px` | Card padding, grid gap |
| `space-8` | `32px` | Section inner spacing |
| `space-10` | `40px` | Large stack |
| `space-12` | `48px` | Page section gap |
| `space-16` | `64px` | Public section spacing, tablet |
| `space-20` | `80px` | Public section spacing, desktop |
| `space-24` | `96px` | Hero/featured spacing |
| `space-32` | `128px` | Large public section spacing |

Semantic layout tokens:

```text
--space-page-x: clamp(1rem, 4vw, 3rem)
--space-section-y: clamp(3rem, 7vw, 7rem)
--space-card: 1.25rem
--space-card-lg: 1.5rem
--space-dashboard-x: 1rem
--space-dashboard-x-md: 1.5rem
--space-dashboard-x-lg: 2rem
```

### 6.2 Layout grid

| Surface | Max width | Grid | Gutters |
|---|---|---|---|
| Public site | `1320px` | 12 columns desktop, 8 tablet, 4 mobile | 24px desktop, 20px tablet, 16px mobile |
| Reading column | `68ch` | Single column | — |
| Dashboard | `1440px` content area | 12 columns desktop, 8 tablet, 4 mobile | 24px desktop, 20px tablet, 16px mobile |
| Dashboard sidebar | `264px` desktop | Fixed rail | — |

Page margins:

- Mobile: `16px`
- Tablet: `32px`
- Desktop: `48px`
- Large desktop: centered container with at least `48px` side space

### 6.3 Section rhythm

- Public desktop section spacing: `96–128px`.
- Public tablet: `64–80px`.
- Public mobile: `48–64px`.
- Dashboard content spacing: `24–32px` between blocks.
- Page header to first content block: `24px`.
- Card grid gap: `24px` desktop, `20px` tablet, `16px` mobile.

### 6.4 Alignment and composition

- Default to left alignment. Avoid centering entire pages.
- Use one asymmetric hero composition on the home page: editorial copy on the left, a functional blood-group matrix or lifeline visual on the right.
- Use full-width bands or tinted surfaces to separate public sections instead of repeating identical card grids.
- Dashboard pages use a consistent page header, stats row, and main content region.
- Use `auto-rows-fr` for card grids so request and donor cards remain equal height.
- Use `min-w-0` on flex children that contain text to allow truncation.
- Handle long names, locations, and request descriptions with `truncate`, `line-clamp-*`, or `break-words`.

### 6.5 Layout wireframes

Public home:

```text
┌──────────────────────────────────────────────────────────┐
│ Navbar: brand · Search · Requests · Funding · Sign in     │
├───────────────────────────────┬──────────────────────────┤
│ Headline + supporting copy    │ Blood group matrix       │
│ Join as a Donor / Search      │ + lifeline motif         │
├───────────────────────────────┴──────────────────────────┤
│ Featured section — one editorial feature, not 3 cards    │
├──────────────────────────────────────────────────────────┤
│ Contact / trust content                                  │
├──────────────────────────────────────────────────────────┤
│ Footer                                                   │
└──────────────────────────────────────────────────────────┘
```

Dashboard shell:

```text
┌──────────────┬───────────────────────────────────────────┐
│ Sidebar      │ Topbar: page title · role · profile        │
│              ├───────────────────────────────────────────┤
│ Role nav     │ Page header + primary action               │
│              ├───────────────────────────────────────────┤
│              │ Stats row / main content / side panel      │
│              │                                           │
└──────────────┴───────────────────────────────────────────┘
```

---

## 7. Border Radius and Shadow Guidelines

### 7.1 Radius scale

| Token | Value | Use |
|---|---|---|
| `--radius-xs` | `6px` | Small chips, tiny controls |
| `--radius-sm` | `8px` | Compact badges, nested surfaces |
| `--radius-md` | `10px` | Buttons, inputs, selects |
| `--radius-lg` | `14px` | Cards, panels |
| `--radius-xl` | `18px` | Large cards, feature panels |
| `--radius-2xl` | `24px` | Dialogs, sheets, hero panels |
| `--radius-full` | `9999px` | Pills, avatars, status dots |
| `--radius` | `0.75rem` | shadcn base radius |

Rules:

- Buttons and inputs: `10px`.
- Cards: `14px`; large feature cards may use `18px`.
- Dialogs: `20–24px`.
- Mobile sheets: rounded top corners only.
- Badges and avatars: full radius.
- Do not use one radius for everything. Hierarchy should be visible in the corner treatment.

### 7.2 Shadow scale

| Token | Value | Use |
|---|---|---|
| `--shadow-xs` | `0 1px 2px rgb(36 27 30 / 0.05)` | Resting cards, inputs |
| `--shadow-sm` | `0 1px 2px rgb(36 27 30 / 0.05), 0 4px 12px -8px rgb(36 27 30 / 0.18)` | Hovered cards, popovers |
| `--shadow-md` | `0 2px 4px rgb(36 27 30 / 0.05), 0 12px 28px -12px rgb(36 27 30 / 0.20)` | Dropdowns, floating panels |
| `--shadow-lg` | `0 4px 8px rgb(36 27 30 / 0.06), 0 24px 48px -20px rgb(36 27 30 / 0.24)` | Dialogs, sheets, sticky navigation |
| `--shadow-focus` | `0 0 0 3px color-mix(in oklch, var(--ring) 35%, transparent)` | Focus rings |

Rules:

- Prefer a `1px` border plus surface tint over a shadow.
- Use shadows only for popovers, dialogs, sticky headers, and interactive card hover.
- Do not apply the same soft grey shadow to every card.
- In dark mode, increase shadow opacity and rely more on borders and surface elevation.
- Never remove focus outlines without a visible replacement.

---

## 8. Component Design

### 8.1 Composition rules

Use the existing shadcn/ui primitives as the foundation. Build product components as explicit variants rather than one universal component with many boolean props.

- Prefer compound components: `Card.Header`, `Card.Content`, `Card.Footer`.
- Create explicit product variants: `DonorCard`, `RequestCard`, `FundingCard`, `StatCard`.
- Create explicit dialogs: `ConfirmDonationDialog`, `DeleteRequestDialog`, `ChangeRoleDialog`.
- Share state through a provider when several subcomponents need it; do not drill props through every layer.
- Use `children` for composition rather than `renderX` props.
- React 19: do not add `forwardRef`; use `use()` for context where appropriate.
- Avoid `isDonor`, `isAdmin`, `showActions`, `compact`, and similar boolean sprawl. Compose the exact UI the role needs.

### 8.2 Buttons

Variants:

- **Primary:** hemoglobin red, white text. Main action only.
- **Secondary:** plasma teal, white text. Search, secondary confirmation, verified actions.
- **Outline:** border and transparent surface. Tertiary actions.
- **Ghost:** navigation and low-emphasis actions.
- **Destructive:** danger red, explicit label, confirmation required.
- **Link:** inline text action with underline offset.

Sizes:

- `sm`: `32px` height, compact tables and toolbars.
- `md`: `40px` height, default.
- `lg`: `44px` height, mobile primary actions and hero CTAs.
- Icon buttons: `40px` minimum; `44px` on touch layouts.

Interaction:

- Hover: darken or tint the surface; do not move layout.
- Active: `translate-y-px` or a subtle inset effect.
- Focus: visible 3px ring using `--ring` with offset.
- Disabled: reduced opacity and no pointer events.
- Loading: spinner plus unchanged label width; keep the button from resizing.
- One primary button per view. Do not place two red buttons side by side.
- Icon-only buttons require `aria-label`.

### 8.3 Cards

Base card:

- White/porcelain surface, `1px` border, `14px` radius.
- Resting shadow `--shadow-xs`; hover shadow only when the whole card is interactive.
- Header: title, optional metadata, optional action.
- Content: readable padding, 20–24px.
- Footer: actions separated by a border or spacing, not by another card.

Product cards:

- **DonorCard:** avatar, name, blood group chip, district/upazila, availability, action. Use only permission-safe fields. Do not expose contact details by default.
- **RequestCard:** status rail and badge, blood group, recipient name, location, date/time, View action. Equal height in grids.
- **FundingCard:** funder name, amount, date, verified status. Do not show unverified payments as completed.
- **StatCard:** large tabular metric, short label, optional icon. Do not invent trend data.
- **EmptyState:** short explanation and one clear next action.

Avoid a page made only of identical cards. Use section bands, feature panels, and varied card widths to create hierarchy.

### 8.4 Inputs

- Height: `40px` default, `44px` on mobile.
- Radius: `10px`.
- Border: `--input`; focus ring: `--ring`.
- Label above the control, always visible.
- Helper text below the control; error text inline and close to the field.
- Use `aria-describedby` for helper and error text.
- Placeholder is an example, not a label.
- Use correct `type`, `inputMode`, `name`, and `autocomplete`.
- Disable spellcheck for email and code-like fields.
- Keep submit enabled until submission starts; show a spinner during the request.
- Focus the first invalid field on submit.
- Warn before navigation when there are unsaved changes.

Search filters:

- Blood group: an 8-option matrix of compact toggle buttons. This is faster to scan than a generic select and becomes a signature element.
- District and upazila: `Select` controls for now; a searchable combobox can be added later if the data set grows.
- Search button: primary or secondary depending on page emphasis; one clear action.
- Results remain hidden until Search is clicked, as required.
- Announce the result count with `aria-live="polite"`.

### 8.5 Forms

Use a consistent form system across authentication, profile, request creation, search, and funding.

Layout:

- Mobile: one column.
- Desktop: two columns for related fields; one column for long text and auth forms.
- Max form width: `640px` for auth and profile; request forms may use the dashboard content width.
- Group related fields with a short section title and `24px` spacing.
- Keep labels above fields and actions at the bottom left or bottom right consistently.

Field behavior:

- Required fields are marked with a visible label and an accessible indicator.
- Errors appear inline below the field and in an error summary at the top of long forms.
- Error text explains how to fix the problem.
- `aria-invalid` is set on invalid controls.
- The first invalid field receives focus after submit.
- Do not disable submit before the user interacts; keep it enabled until the request starts.
- Show a spinner and specific label during submission.
- Preserve entered values after a recoverable error.
- Warn before leaving with unsaved changes.

Specific forms:

- **Registration:** name, email, avatar, blood group, district, upazila, password, confirm password. Use a clear avatar upload preview and remove action.
- **Login:** email and password; no unnecessary fields.
- **Profile:** avatar, name/email display rules, blood group, district, upazila. Save and cancel actions are explicit.
- **Donation request:** recipient, location, blood group, date, time, and any confirmed extra fields. Use a two-column desktop layout.
- **Search:** blood group matrix, district, upazila, Search, Reset. Results stay hidden until submit.
- **Donate confirmation:** read-only donor name and email, request summary, Confirm Donation, Cancel.
- **Funding:** amount and payment action. Currency and limits remain open in `OQ-008`.

### 8.6 Dialogs and sheets

- Desktop dialog width: `480–560px`.
- Radius: `20–24px`.
- Title, short description, content, footer actions.
- Primary action on the right; cancel on the left.
- Destructive actions use explicit labels such as “Delete Request,” not “OK.”
- Focus trap, Escape to close, return focus to the trigger, scroll lock, and `overscroll-behavior: contain`.
- Motion: fade and scale from `0.98` to `1` over `160–200ms`; respect `prefers-reduced-motion`.
- On mobile, use a `Sheet` for long filters and the chatbot; keep short confirmations as dialogs.
- The Donate dialog shows the donor name and email as read-only values, a request summary, and a clear Confirm Donation action.

### 8.7 Tables

`table` is not currently installed in `src/components/ui`; this is a design direction for a future approved addition.

Desktop:

- Semantic table with a caption or accessible label.
- Sticky header; row height `56–64px`.
- Header labels: `12–13px`, medium weight, sentence case.
- Data: `14–16px`; numeric columns right-aligned with tabular numerals.
- Use subtle row separators; avoid zebra striping.
- Hover row background: `--muted`; selected row: `--accent`.
- Status uses a badge with text and icon, not color alone.
- Row actions live in a dropdown menu with clear labels.
- Sortable headers use buttons and `aria-sort`.
- Loading uses skeleton rows; empty and error states occupy the table area.

Mobile:

- Prefer stacked record cards over a squeezed table.
- If horizontal scrolling is unavoidable, keep the primary identifier column sticky and provide a visible scroll affordance.
- Keep the primary action reachable without horizontal scrolling.

### 8.8 Badges and status

- Badge: full radius, `12px` label, medium weight, optional dot or icon.
- Status rail: `3px` left edge on request cards, using the status color.
- Always include the status word. Do not rely on the rail or dot alone.
- Blood group chips: compact, high-contrast, with the true minus sign.
- Use a single badge style family; do not create a new pill for every feature.

---

## 9. Theme Technology: next-themes and CSS Variables

### 9.1 Current state

`next-themes` is **not installed** in the current `client/package.json`. This section describes the intended future theme architecture only.

The current CSS already supports class-based dark mode through:

```css
@custom-variant dark (&:is(.dark *));
```

and the `.dark` token block in `globals.css`. That is the correct foundation for `next-themes`.

### 9.2 Future provider setup

When theme support is approved for implementation, add one client-side provider near the root of the App Router:

- `ThemeProvider` from `next-themes`
- `attribute="class"`
- `defaultTheme="system"`
- `enableSystem`
- `disableTransitionOnChange`
- `enableColorScheme` left at its default so native controls and scrollbars match the theme

The provider should wrap the application once in the root layout. The `<html>` element needs `suppressHydrationWarning` because `next-themes` applies the theme class before hydration.

### 9.3 Theme options

The theme control must offer exactly three choices:

1. **Light**
2. **Dark**
3. **System**

Behavior:

- Default to **System**.
- Respect the operating-system preference on first visit.
- Persist the user's explicit choice in browser storage.
- Update when the system preference changes while System is selected.
- Show the selected option with a check indicator or selected state, not color alone.
- Use `Sun`, `Moon`, and `Monitor` icons from Lucide.
- Give the trigger an accessible label such as “Change theme.”
- Keep the trigger stable in size to avoid layout shift.
- Use a small mounted guard for the selected icon or label to avoid hydration mismatch; keep the button shell stable.

### 9.4 CSS variable architecture

Use three token layers:

1. **Primitive tokens** — raw brand values such as `--brand-hemoglobin-600`.
2. **Semantic tokens** — `--background`, `--foreground`, `--primary`, `--card`, `--border`, `--status-pending-bg`.
3. **Component tokens** — optional aliases such as `--button-height`, `--card-padding`, `--dialog-width`.

Rules:

- Components use semantic and component tokens only.
- Light values live under `:root`.
- Dark values live under `.dark`.
- Map tokens through `@theme inline` so Tailwind utilities such as `bg-primary`, `text-muted-foreground`, and `border-border` work normally.
- Use the `dark:` variant only for exceptions that cannot be expressed with a token.
- Do not duplicate color values inside individual components.
- Do not create a second theme system alongside shadcn tokens.

### 9.5 Theme transition behavior

- Let the theme change happen immediately to avoid a muddy color transition.
- Use `disableTransitionOnChange` on the provider.
- If a subtle transition is desired later, limit it to background, border, and text color on a few surfaces for `120–150ms`.
- Never animate every token globally.
- Respect `prefers-reduced-motion`.

### 9.6 Accessibility and theme support

- Do not rely on theme color to communicate status.
- Keep focus rings visible in both themes.
- Test native controls, scrollbars, selects, and dialogs in dark mode.
- Set `color-scheme` through the theme provider or document styles.
- Keep the theme toggle keyboard accessible.
- Ensure the page does not flash the wrong theme on first load.
- If a theme-color meta tag is used, keep it aligned with the current background; this is optional for the initial implementation.

---

## 10. Public Website Design Direction

### 10.1 Navbar

- Height: `72px` desktop, `64px` mobile.
- Brand wordmark plus lifeline glyph.
- Links: Home, Search Donors, Donation Requests, Funding.
- Right side: theme toggle, Sign In, and a primary Join as a Donor action.
- Sticky with a translucent porcelain background and a `1px` bottom border.
- Mobile: menu button opens a `Sheet`; keep the primary action visible.
- Active link uses a short underline or tinted background, not a second red button.

### 10.2 Home page

- Asymmetric hero: left editorial copy, right functional blood-group matrix or lifeline visual.
- Working headline direction: “Blood moves. So do we.” — final copy to be approved.
- Primary CTA: Join as a Donor. Secondary CTA: Search Donors.
- Do not use a generic hero with a large number and gradient.
- Featured section: one editorial feature or a single highlighted request/story. Do not default to three identical feature cards.
- Contact Us: simple, accessible contact block; content is open in `OQ-013`.
- Footer: brand, navigation, medical disclaimer, contact, and emergency guidance. Keep it calm and uncluttered.

### 10.3 Donation requests page

- Page header explains that only Pending requests are shown.
- Request board uses equal-height cards with a status rail and clear required fields.
- Each card shows recipient name, location, blood group, date, time, and View.
- Use a responsive grid: 1 column mobile, 2 tablet, 3 desktop.
- Empty state: explain that there are no pending requests and offer a link to create one or search donors.
- Do not expose private request details on the public listing.

### 10.4 Donor search page

- Filter panel first: blood group matrix, district, upazila, Search.
- Results area starts as an intentional empty state; no donors before Search is clicked.
- After search: result count, active filter summary, and donor cards.
- Donor cards show only approved, privacy-safe fields.
- Use `aria-live` for the result count and loading state.
- Mobile: filters in a `Sheet`; keep the active filter summary visible.

### 10.5 Request details page

- Login-required page with a clear summary panel.
- Show request status, blood group, recipient, location, date, time, and available details.
- Logged-in donor sees a primary Donate action.
- Donate opens the confirmation dialog with read-only donor name/email.
- Do not show Done/Cancel controls unless the request is inprogress.

### 10.6 Funding page

- Treat funding as a transparent ledger, not a marketing page.
- Show funder name, amount, date, and verified status.
- Give Fund is the primary action.
- Never present an unverified payment as completed.
- Use tabular numerals and `Intl.NumberFormat`; currency remains open in `OQ-008`.

### 10.7 Authentication pages

- Desktop: split layout with a brand/lifeline panel on the left and the form on the right.
- Mobile: single column with the brand panel reduced to a compact header.
- Avoid a generic centered card floating in empty space.
- Show password requirements and field errors clearly.
- Registration includes avatar upload, blood group, district, and upazila.

### 10.8 Chatbot

- Floating “Ask” button with a clear label or accessible tooltip.
- Panel or sheet with a calm teal accent, not primary red.
- Visible limitation: “General donation information, not medical advice.”
- Suggested questions for the four supported topics.
- Input, send action, loading state, and error recovery.
- Do not expose provider credentials or internal prompts.

---

## 11. Dashboard Design Direction

### 11.1 Shared dashboard shell

- Desktop sidebar: `264px`, persistent.
- Tablet: collapsible icon rail with tooltips.
- Mobile: sidebar becomes a `Sheet`.
- Topbar: page title, role badge, theme toggle, profile menu.
- Content area: max `1440px`, padding `32px` desktop, `24px` tablet, `16px` mobile.
- Active navigation: tinted background, red left rail, and medium-weight label. Do not rely on color alone.
- Page header pattern: title, short description, primary action on the right.
- Keep the shell consistent across roles; vary only navigation, metrics, and content.

### 11.2 Role accents

Use role accents only in the role badge and active sidebar treatment:

- Donor: hemoglobin red.
- Volunteer: plasma teal.
- Admin: platelet amber or ink.

Primary actions remain hemoglobin red across all roles to preserve action semantics.

### 11.3 Donor dashboard

Menu: Dashboard Home, Profile, My Donation Requests, Create Donation Request.

Home:

- Welcome header with a direct Create Donation Request action.
- Latest three donation requests, as required.
- Status rail and badges on request cards.
- A compact “next step” panel for profile or request actions if needed.
- Do not invent donation totals or charts that are not backed by confirmed requirements.

My requests:

- Equal-height request cards or a compact list with status, date, and actions.
- Done/Cancel controls appear only for inprogress requests.
- Delete requires confirmation.

Profile:

- Readable profile summary with avatar, blood group, district, upazila.
- Editable fields use the standard form layout.
- Show save, cancel, and unsaved-change behavior clearly.

### 11.4 Volunteer dashboard

Menu: Dashboard Home, Profile, All Blood Donation Requests.

Home:

- Total funding stat card.
- Request work queue with filters and status actions.
- Prefer a table on desktop and stacked request cards on mobile.
- Status action group is visible only when allowed.
- No user management, role changes, or admin-only controls.

All requests:

- Served at `/dashboard/all-blood-donation-request` for both Admin and Volunteer with the same listing UI, status and blood-group filters, pagination, and responsive card/table behavior.
- Dense but breathable operational view.
- Filters for status and blood group if the final product supports them.
- Clear status transitions and confirmation for destructive or irreversible actions.
- Empty, loading, and error states are explicit.
- Actions are permission-aware within the shared listing: Admin keeps request management actions; Volunteer sees only view details and status actions, with no create, edit, delete, or other admin controls.
- Do not render Volunteer management controls as a security boundary; the backend rejects unsupported Volunteer mutations.

### 11.5 Admin dashboard

Menu: Dashboard Home, Profile, All Users, All Blood Donation Requests.

Home:

- Total users, total funding, and total requests.
- Charts only after metrics are confirmed in `OQ-006`.
- Use a 12-column layout: stats row, primary chart, secondary panel.
- Do not fill empty chart slots with invented data.

All users:

- Table with name, email, role, status, and actions.
- Role and status badges use text plus color.
- Block/unblock and role changes use confirmation dialogs with explicit consequences.
- Destructive actions are separated from routine actions.

All requests:

- Uses the same `/dashboard/all-blood-donation-request` shared listing and filters as the Volunteer view, with Admin-only management actions kept permission-aware.
- Table with status, blood group, recipient, location, date, owner, and actions.
- Admin management actions are explicit and permission-aware.
- Mobile becomes a card list.

### 11.6 Charts

- Wait for confirmed metrics before implementing charts.
- Use line charts for time series, horizontal bars for comparisons, and donuts only for 2–3 part composition.
- No 3D charts, no decorative gradients, no unnecessary animation.
- Use chart tokens `--chart-1` through `--chart-5`.
- Provide labels, a legend, and a data-table alternative.
- Do not rely on color alone; use patterns or direct labels where needed.
- Keep chart containers at a minimum height of `220px` on mobile.

---

## 12. Responsive Design Guidelines

| Breakpoint | Layout behavior |
|---|---|
| Mobile `< 640px` | 4-column grid; 16px margins; stacked cards; single-column forms; filters in a sheet; dialogs full-width with 16px margins; tables become cards; primary actions stay reachable; 44px touch targets. |
| Tablet `640–1023px` | 8-column grid; 20–32px margins; 2-column card grids; dashboard sidebar becomes an icon rail or collapsible panel; tables may scroll horizontally with a sticky identifier column. |
| Desktop `1024–1439px` | 12-column grid; 32–48px margins; 3-column card grids; persistent dashboard sidebar; centered dialogs; full tables; wider hero composition. |
| Large desktop `≥ 1440px` | Centered max-width containers; more whitespace, not larger body text; dashboard content capped at a readable width. |

Additional rules:

- Mobile-first CSS.
- Use `clamp()` for display type and page spacing.
- Use `env(safe-area-inset-*)` for full-bleed mobile layouts.
- Avoid horizontal scrolling; use `min-w-0` and truncation for long content.
- Use `overscroll-behavior: contain` in sheets, dialogs, and chat panels.
- Keep the primary action visible on mobile without covering content.
- Test hybrid touch devices, not only narrow desktop windows.
- Respect reduced motion at every breakpoint.

---

## 13. Accessibility Guidelines

Target **WCAG 2.2 AA** as the baseline.

### 13.1 Structure and semantics

- Use semantic HTML first: `button`, `a`, `label`, `table`, `nav`, `main`, `header`, `footer`.
- One `h1` per page; headings must be hierarchical.
- Add a skip link to main content.
- Use `scroll-margin-top` for heading anchors under sticky headers.
- Use `aria-current="page"` for active navigation.

### 13.2 Keyboard and focus

- Every interactive element is keyboard reachable.
- Visible `:focus-visible` ring using `--ring`; never remove focus without replacement.
- Dialogs trap focus, close on Escape, and return focus to the trigger.
- Sticky headers and overlays must not cover the focused element.
- Icon-only buttons require `aria-label`.
- Do not use clickable `div` or `span` elements.

### 13.3 Forms

- Every input has a visible label or accessible name.
- Use `aria-describedby` for helper and error text.
- Errors appear inline next to the field; focus the first error on submit.
- Use correct `type`, `inputMode`, `name`, and `autocomplete`.
- Do not block paste.
- Keep the submit button enabled until submission starts; show a spinner during the request.
- Warn before navigation when there are unsaved changes.
- Do not use `autoFocus` on mobile without a clear reason.

### 13.4 Status and feedback

- Status is conveyed by text, icon, or pattern, not color alone.
- Async updates use `aria-live="polite"` for result counts, validation summaries, and toast messages.
- Loading states end with an ellipsis.
- Empty states explain what is missing and what to do next.
- Error messages explain the problem and the fix.

### 13.5 Media and data

- Images need `alt`; decorative images use `alt=""`.
- Images need explicit dimensions to prevent layout shift.
- Below-fold images use lazy loading; above-fold hero images may use priority loading.
- Charts need a summary, labels, and a data-table alternative.
- Tables need captions or accessible labels, header scope, and accessible sort controls.
- Use `Intl.DateTimeFormat` and `Intl.NumberFormat`; do not hardcode dates, times, or currency formats.
- Blood group notation includes an accessible label such as “O negative.”

### 13.6 Motion and theming

- Honor `prefers-reduced-motion`; disable non-essential motion.
- Animate only `transform` and `opacity`.
- Avoid `transition: all`; list properties explicitly.
- Animations must be interruptible.
- Set `color-scheme: dark` on the document for dark mode.
- Keep the theme-color meta tag aligned with the page background.
- Do not disable zoom or use `user-scalable=no`.

### 13.7 Touch and layout

- Touch targets at least `44×44px` where practical.
- Use `touch-action: manipulation` on interactive controls.
- Do not rely on gesture-only actions; provide tap/click and keyboard alternatives.
- Test at 200% zoom and with long translated strings.

---

## 14. Subtle Animations and Micro-interactions

### 14.1 Motion principles

- Motion should explain a change or confirm an action. It should not decorate the page.
- Use one orchestrated moment on the public home page, not repeated section reveals.
- Keep interactions fast: `120–240ms`.
- Animate only `transform` and `opacity`.
- Avoid `transition: all`.
- Respect `prefers-reduced-motion`.
- Do not animate layout properties such as width, height, top, or left.
- Do not use scroll-triggered fade-ins on every section.
- Do not use count-up animations for dashboard numbers.
- Do not use confetti, bouncing icons, or looping decorative motion.

### 14.2 Motion tokens

```text
--duration-fast: 120ms
--duration-base: 180ms
--duration-slow: 240ms
--ease-standard: cubic-bezier(0.2, 0, 0, 1)
--ease-emphasized: cubic-bezier(0.2, 0.8, 0.2, 1)
```

### 14.3 Micro-interaction rules

| Element | Interaction |
|---|---|
| Buttons | Hover tint, `translate-y-px` on active, visible focus ring, spinner while loading. No bounce. |
| Cards | Only interactive cards lift `2px` with a slightly stronger shadow over `150ms`. Static cards do not animate. |
| Inputs | Focus ring and label color transition over `120ms`. Errors appear inline; do not shake the field. |
| Dialogs | Fade and scale from `0.98` to `1` over `160–200ms`; overlay fades in. |
| Sheets | Slide from the edge over `180–220ms`; backdrop fades. |
| Dropdowns and selects | Fade and slide `4px` over `120–160ms`. |
| Sidebar | Active indicator moves over `150ms`; mobile sheet uses the standard sheet motion. |
| Theme toggle | Theme change is immediate; do not animate every color token. |
| Status change | A changed badge may fade or briefly highlight over `180ms`; announce the change with `aria-live`. |
| Search results | Fade in results once after loading; do not stagger every card. |
| Skeletons | Use a slow opacity pulse, not a bright shimmer. Disable under reduced motion. |
| Chatbot | Panel slides/fades over `180ms`; new messages fade in over `120ms`. |
| Toasts | Fade/slide over `160ms`; do not stack more than necessary. |
| Charts | Animate once on first load over `300–400ms`; no continuous motion. Disable under reduced motion. |

### 14.4 Interaction details

- Use `@media (hover: hover)` for hover-only effects so touch devices do not retain hover states.
- Keep focus rings visible above sticky headers and overlays.
- Use `overscroll-behavior: contain` in dialogs, sheets, and chat panels.
- Use `touch-action: manipulation` on buttons and links.
- Ensure animations are interruptible by user input.
- Use `aria-live` for async updates, not motion alone.

---

## 15. Implementation Guardrails

These are future rules; none are applied yet.

1. Keep shadcn/ui primitives in `src/components/ui`.
2. Build product components in `components/shared` or feature folders, not inside the primitive directory.
3. Use semantic tokens only; no raw hex values in components.
4. Map custom tokens through `@theme inline` so Tailwind utilities remain the primary styling API.
5. Keep `components.json` on `base-nova`, `cssVariables: true`, and the existing aliases.
6. Use explicit component variants and compound components; avoid boolean prop sprawl.
7. Do not add `next-themes`, the `table` primitive, or a chart library without approval.
8. Do not invent chart metrics, funding currency, featured content, or contact details.
9. Keep the current Geist setup as fallback until the display font is approved.
10. Do not change application source or backend code as part of design-system planning.

### Open product decisions that affect the design

- `OQ-001`: blood group, district, and upazila values.
- `OQ-002`, `OQ-003`, `OQ-005`: validation rules, password rules, and request constraints.
- `OQ-006`: mandatory chart measures.
- `OQ-008`: Stripe currency and amount limits.
- `OQ-012`: chatbot provider and access model.
- `OQ-013`, `OQ-014`: Contact Us and Featured Section content.
- `OQ-017`: avatar upload constraints.

---

## 16. Summary

**Circulation** gives the Blood Donation Platform a distinctive but practical identity:

- **Hemoglobin red** for action and brand.
- **Plasma teal** for secondary and verified states.
- **Porcelain, ink, and rosewash** for a calm clinical surface.
- **Instrument Serif + Geist** for an editorial public voice and a precise product UI.
- **Lifeline trace** and the **blood group matrix** as the signature visual devices.
- **Border-first, shadow-light** surfaces with restrained motion.
- **Explicit, composable components** built on the existing shadcn/ui foundation.
- **Light, Dark, and System themes** through `next-themes` and CSS variables.
- **Accessible, responsive behavior** designed in from the start.

This proposal intentionally does not implement the system. It defines the direction, tokens, component rules, theme approach, motion rules, and page-level patterns to apply in a later approved implementation phase.
