# BiteWise Design System

Status: **Written**. Visual tokens are **Implemented** in `tailwind.config.ts` and `src/index.css`; the app shell and landing page use them, while real feature states have not yet been built. The internal app pages were refreshed to the bold Malaysian food-tech direction on 2026-12-03 (§5.2).  
Last reviewed: 2026-12-03  
Source of truth: BiteWise Master Prompt, project discussion and `docs/PRD.md`.

This document defines the single visual language for every BiteWise page. Every feature must use these tokens and components. Do not randomly choose different styles for individual features.

---

## 1. Brand identity

Product name: **BiteWise**  
Tagline: **Eat Smart. Spend Less.**  
Product category: AI-powered food, meal-planning and budgeting application.

Brand identity statement:

> BiteWise is a friendly but professional food-planning companion that helps students and everyday users make smarter choices about what they cook, what they spend and what they eat.

The identity combines:

- Food warmth: cream, green and fresh lime.
- Practical intelligence: clean layouts and clear data.
- Trust: honest estimates, visible sources and calm warnings.
- Student friendliness: simple language, lightweight interactions and non-intimidating visuals.

The app should look like a real consumer food-tech product, not a basic university CRUD project.

### Brand rationale before application

| Brand element | Proposed choice | Rationale |
|---|---|---|
| Primary colour | Forest green | Suggests food, growth, balance and trust without feeling clinical |
| Secondary surface | Warm cream | Feels homely and student-friendly while softer than pure white |
| Accent | Fresh lime | Communicates freshness and smart recommendations; used sparingly |
| Text | Dark green-black | Strong readability with a food/natural feel |
| Visual metaphor | Leaf, bowl, plate and simple food geometry | Immediately communicates meal planning |
| Tone | Calm, practical, encouraging | Supports budgeting and nutrition decisions without shame or pressure |

---

## 2. Brand personality

BiteWise should feel:

| Trait | How it appears in UI |
|---|---|
| Friendly | Warm surfaces, plain-language labels, encouraging empty states |
| Modern | Clean cards, generous spacing, consistent iconography |
| Clean | Limited palette, restrained shadows, clear hierarchy |
| Trustworthy | Source labels, estimate labels, honest warnings, no fake data |
| Accessible | Strong contrast, visible focus, readable type |
| Food-focused | Food imagery, green/cream palette, ingredient-oriented components |
| Student-friendly | Simple forms, budget-first language, low-friction guest mode |
| Professional | Consistent layout, predictable interactions, no gimmicks |

BiteWise must not feel:

- Clinical like a medical app.
- Gamified like a diet challenge.
- Cheap like a discount coupon site.
- Overly technical like a developer tool.
- Misleading like a live grocery price comparison service.

---

## 3. Design principles

1. **Clarity before decoration** — users must understand cost, nutrition and safety quickly.
2. **One system everywhere** — all pages use the same tokens and components.
3. **Honest data** — estimates, sources and fallback labels are always visible where relevant.
4. **Calm guidance** — the app helps users decide without overwhelming them.
5. **Accessible by default** — keyboard, contrast and mobile behaviour are built in.
6. **Reuse over reinvention** — shared components are preferred over page-specific styles.
7. **Mobile-first practicality** — students will use the app on phones.
8. **Progressive disclosure** — show the most important information first.
9. **No fake success** — do not display invented charts or completed states.
10. **Consistent feedback** — every meaningful action has a visible, honest response.

---

## 4. Primary colour palette

Forest green is the primary brand colour. It is used for primary actions, active navigation, key headings and brand marks.

| Token | Hex | Tailwind name | Use |
|---|---|---|---|
| `primary.900` | `#123627` | `primary-900` | Deepest brand accent, selected text backgrounds |
| `primary.800` | `#1B4332` | `primary-800` | Primary buttons, brand header, active navigation |
| `primary.700` | `#245842` | `primary-700` | Primary hover |
| `primary.600` | `#2D6A4F` | `primary-600` | Links, secondary emphasis |
| `primary.100` | `#D8EBE2` | `primary-100` | Selected rows, soft green surfaces |
| `primary.50` | `#EFF7F3` | `primary-50` | Subtle page sections and hover backgrounds |

Usage:

- Use `primary.800` for the main call to action on each page.
- Use `primary.700` on hover.
- Use `primary.600` for links and inline emphasis.
- Use `primary.100` and `primary.50` for selected or quiet surfaces.

---

## 5. Secondary colour palette

Warm cream and fresh lime support the primary green.

| Token | Hex | Tailwind name | Use |
|---|---|---|---|
| `secondary.cream` | `#FFF8ED` | `cream` | Page background |
| `secondary.lime` | `#A3E635` | `lime` | Accent badges, small highlights |
| `secondary.limeDark` | `#7CB518` | `lime-dark` | Lime hover, accent borders |
| `secondary.mint` | `#D9F2E6` | `mint` | Nutrition/success-adjacent soft surfaces |
| `secondary.peach` | `#FFE3C2` | `peach` | Warm promotional or tip surfaces |

Usage:

- Use cream as the global app background.
- Use lime sparingly; never for body text.
- Use dark text on lime surfaces.
- Use mint for calm positive highlights, not as a replacement for semantic success.
- Use peach for tips and guidance, not errors.

### 5.1 Editorial landing palette

The public landing page uses the same brand colours with a warmer, more editorial treatment. These tokens are for marketing surfaces; feature dashboards remain token-driven and restrained.

| Token | Hex | Tailwind name | Use |
|---|---|---|---|
| Ivory | `#FBF7EF` | `ivory` | Landing page background |
| Forest | `#173F2E` | `forest` | Headings, primary actions, dark feature sections |
| Charcoal | `#1E2722` | `charcoal` | Body copy on light surfaces |
| Sage light | `#E7EEE4` | `sage-light` | Soft editorial panels and illustration shapes |
| Sage deep | `#6E8A71` | `sage-deep` | Muted numeric decoration on light surfaces |
| Terracotta | `#C76F4E` | `terracotta` | Large accents, dots and decorative shapes |
| Terracotta deep | `#98482D` | `terracotta-deep` | Small labels and links that need AA contrast |

Editorial rules:

- Use Fraunces for marketing headings and Inter for all UI copy.
- Keep small terracotta text on `terracotta-deep`; reserve bright terracotta for large type and shapes.
- Pair photography with organic shapes; do not scatter unrelated decorative images.
- Static product previews must say they are illustrative and contain no saved records.

### 5.2 Bold app palette (2026-12-03 UI refresh)

The seven internal app pages (dashboard, recipe generator, budget planner, nutrition tracker, meal planner, student mode, Cook With Me) and the app shell were refreshed to the approved "Bold Modern Malaysian Food-Tech" reference: deep forest-green sidebar, vibrant red active navigation and primary actions, warm yellow/orange decorative shapes, cream backgrounds and real Malaysian food photography. The public landing, login and signup pages keep the editorial palette above, so the new tokens are strictly additive and never override the originals.

| Token | Hex | Tailwind name | Use |
|---|---|---|---|
| `chilli.600` | `#D02F2C` | `chilli-600` | Primary action buttons (`Button variant="chilli"`), active navigation pill, macro/calorie progress fills |
| `chilli.700` | `#B4231C` | `chilli-700` | Red hover, red eyebrow text |
| `chilli.500` | `#E5383B` | `chilli-500` | Decorative red dots and chart accents |
| `chilli.50/100` | `#FDECEC` / `#FBD8D5` | `chilli-50` / `chilli-100` | Red tint surfaces for badges and pills |
| `turmeric.300` | `#FFD166` | `turmeric-300` | Warm yellow decorative shapes and the sidebar leaf badge |
| `turmeric.400` | `#F5B301` | `turmeric-400` | Yellow accents and highlights |
| `turmeric.500` | `#E89A0C` | `turmeric-500` | Carbohydrate bars and chart accent colour |
| `turmeric.600` | `#B45309` | `turmeric-600` | AA-contrast amber text on light surfaces |
| `mango` | `#FFA94D` | `mango` | Soft orange decorative blobs and category colours |

Usage rules for the refreshed app pages:

- The deep forest-green sidebar (`bg-forest`) carries the brand; the active page shows the red `chilli-600` pill.
- Red is reserved for the single most important action per view and active states; it is not a background colour.
- Yellow/orange shapes are decorative only (behind page headers via `AppHeroHeader`), never behind body text.
- Progress semantics: protein `chilli-600`, carbohydrates `turmeric-500`, fat `forest`; budget fills reuse the existing status logic (forest / warning / danger).
- Charts use `#D02F2C`, `#173F2E`, `#E89A0C`, `#FFA94D`, `#A9BCA6`, `#FFE3C2` on grid `#DDE5DC`.
- Mobile keeps the same identity: a compact bottom tab bar with a red active indicator replaces the desktop rail.
- Recipe and meal cards carry no photography (2026-12): the `FoodImage` component, the local dish photo library and the runtime photo resolution were all removed. The only food photograph is the static dashboard hero (`public/images/dashboard-hero.jpg`, credited in `public/images/CREDITS.md`); the welcome page keeps its four lifestyle photographs and decorative ingredient illustrations.
- No gradients; not every card a different colour; contrast and readability stay first.

---

## 6. Neutral colours

Neutral colours provide structure and readability.

| Token | Hex | Tailwind name | Use |
|---|---|---|---|
| `neutral.ink` | `#17201B` | `ink` | Primary text |
| `neutral.muted` | `#66736B` | `muted` | Secondary text |
| `neutral.subtle` | `#66736B` | `subtle` | Captions and disabled-like text (lightest caption tone that meets WCAG AA 4.5:1 on cream, white and canvas) |
| `neutral.surface` | `#FFFFFF` | `surface` | Cards, dialogs, inputs |
| `neutral.canvas` | `#F4F7F2` | `canvas` | Muted content background |
| `neutral.border` | `#DDE5DC` | `border-soft` | Borders and dividers |
| `neutral.borderStrong` | `#BFC9BF` | `border-strong` | Stronger input borders |

Usage:

- Use `ink` for headings and body text.
- Use `muted` for supporting text.
- Use `border-soft` for most card/input borders.
- Use `border-strong` only where a boundary needs more emphasis.

---

## 7. Semantic colours

Semantic colours communicate status and must always be paired with text or icons.

| Token | Hex | Tailwind name | Use |
|---|---|---|---|
| `success.600` | `#2C7749` | `success` | Saved, completed, within budget (AA on success background) |
| `success.50` | `#E8F5EC` | `success-bg` | Success alert background |
| `warning.600` | `#B7791F` | `warning` | Estimates, budget warnings |
| `warning.50` | `#FFF4D6` | `warning-bg` | Warning alert background |
| `danger.600` | `#B42318` | `danger` | Errors, allergy danger, over budget |
| `danger.50` | `#FDECEA` | `danger-bg` | Error alert background |
| `info.600` | `#2563EB` | `info` | Informational notes |
| `info.50` | `#EAF2FF` | `info-bg` | Info alert background |

Semantic rules:

- Allergy conflicts use `danger`, never `warning` alone.
- Estimated prices use `warning` styling with the word “Estimated”.
- Budget overrun uses `danger`.
- Budget nearing limit uses `warning`.
- Fallback source uses `info` or neutral styling, never success.
- Success is reserved for completed user actions or safe states.

---

## 8. Colour usage rules

- Never rely on colour alone to communicate meaning.
- Use primary green for the single most important action in a view.
- Use lime only for small highlights and badges.
- Use cream for page background, white for content surfaces.
- Use semantic colours consistently across all features.
- Keep body text on surfaces with sufficient contrast.
- Use text labels such as “Estimated”, “Fallback”, “Saved” and “Over budget”.
- Do not create feature-specific colours.

### Tailwind token implementation

```ts
// tailwind.config.ts — proposed token structure
export default {
  theme: {
    extend: {
      colors: {
        primary: {
          50: "#EFF7F3",
          100: "#D8EBE2",
          600: "#2D6A4F",
          700: "#245842",
          800: "#1B4332",
          900: "#123627",
        },
        cream: "#FFF8ED",
        lime: {
          DEFAULT: "#A3E635",
          dark: "#7CB518",
        },
        mint: "#D9F2E6",
        peach: "#FFE3C2",
        ink: "#17201B",
        muted: "#66736B",
        subtle: "#66736B",
        surface: "#FFFFFF",
        canvas: "#F4F7F2",
        "border-soft": "#DDE5DC",
        "border-strong": "#BFC9BF",
        success: {
          DEFAULT: "#2C7749",
          bg: "#E8F5EC",
        },
        warning: {
          DEFAULT: "#B7791F",
          bg: "#FFF4D6",
        },
        danger: {
          DEFAULT: "#B42318",
          bg: "#FDECEA",
        },
        info: {
          DEFAULT: "#2563EB",
          bg: "#EAF2FF",
        },
      },
      fontFamily: {
        sans: ["Inter Variable", "Inter", "ui-sans-serif", "system-ui", "sans-serif"],
        display: ["Fraunces Variable", "Georgia", "Cambria", "serif"],
      },
      spacing: {
        0: "0px",
        px: "1px",
        0.5: "2px",
        1: "4px",
        1.5: "6px",
        2: "8px",
        3: "12px",
        4: "16px",
        5: "20px",
        6: "24px",
        8: "32px",
        10: "40px",
        12: "48px",
        16: "64px",
      },
      borderRadius: {
        sm: "6px",
        md: "10px",
        lg: "14px",
        xl: "20px",
        "2xl": "28px",
        full: "9999px",
      },
      boxShadow: {
        card: "0 1px 2px rgba(23,32,27,0.05), 0 6px 18px rgba(23,32,27,0.06)",
        raised: "0 8px 24px rgba(23,32,27,0.10)",
        dialog: "0 20px 60px rgba(23,32,27,0.18)",
      },
    },
  },
};
```

### Proposed shadcn/ui CSS variables

```css
:root {
  --background: 53 100% 97%;   /* cream */
  --foreground: 151 16% 11%;   /* ink */
  --card: 0 0% 100%;
  --card-foreground: 151 16% 11%;
  --popover: 0 0% 100%;
  --popover-foreground: 151 16% 11%;
  --primary: 151 43% 18%;      /* forest green */
  --primary-foreground: 0 0% 100%;
  --secondary: 120 20% 95%;
  --secondary-foreground: 151 16% 11%;
  --muted: 120 20% 95%;
  --muted-foreground: 140 6% 43%;
  --accent: 84 78% 55%;        /* lime */
  --accent-foreground: 151 25% 12%;
  --destructive: 4 70% 43%;
  --destructive-foreground: 0 0% 100%;
  --border: 120 15% 87%;
  --input: 120 15% 87%;
  --ring: 151 43% 18%;
  --radius: 0.875rem;
}
```

Contrast must be verified during implementation, especially for accent and semantic background combinations.

---

## 9. Typography

Font family:

- UI copy: Inter Variable, with an Inter/system fallback.
- Editorial marketing headings: Fraunces Variable, with a serif fallback.
- Only the public landing page uses the display family; application pages keep Inter for clarity.
- Avoid adding further font families.

Typography rules:

- Use sentence case for headings and buttons.
- Use tabular numerals for money, dates and nutrition numbers.
- Keep body text between 14 px and 16 px.
- Avoid long paragraphs in dense dashboard cards.
- Use semibold for labels that need emphasis.

---

## 10. Font hierarchy

| Level | Token | Use |
|---|---|---|
| Hero | `text-hero` | Editorial landing headline |
| Display | `text-display` | Large marketing statement |
| Section | `text-section` | Editorial section heading |
| H1 | `text-h1` | Main page title |
| H2 | `text-h2` | Major section heading |
| H3 | `text-h3` | Card or subsection heading |
| H4 | `text-h4` | Small group heading |
| Body | `text-body` | Main content |
| Body small | `text-body-sm` | Secondary paragraphs |
| Label | `text-label` | Form labels and table headers |
| Caption | `text-caption` | Metadata, timestamps and footnotes |
| Numeric large | `text-number-lg` | Dashboard figures and budget totals |
| Numeric medium | `text-number-md` | Card values and chart labels |

---

## 11. Font sizes and weights

| Token | Size | Line height | Weight | Example use |
|---|---:|---:|---:|---|
| `text-hero` | 44–84 px | 0.98em | 600 | Landing hero |
| `text-section` | 32–52 px | 1.05em | 600 | Landing section heading |
| `text-display` | 40 px | 48 px | 700 | Large marketing statement |
| `text-h1` | 32 px | 40 px | 700 | Page title |
| `text-h2` | 24 px | 32 px | 650 | Section heading |
| `text-h3` | 20 px | 28 px | 600 | Card heading |
| `text-h4` | 16 px | 24 px | 600 | Small heading |
| `text-body` | 16 px | 24 px | 400 | Paragraph |
| `text-body-sm` | 14 px | 20 px | 400 | Secondary text |
| `text-label` | 14 px | 20 px | 500–600 | Form labels |
| `text-caption` | 12 px | 16 px | 500 | Metadata |
| `text-number-lg` | 28–32 px | 36 px | 700 | Remaining budget |
| `text-number-md` | 18–20 px | 28 px | 650 | Stat card values |

Weight scale:

- 400: body copy.
- 500: labels and metadata.
- 600: subheadings and active navigation.
- 650/700: page headings and key numbers.

---

## 12. Spacing scale

Use the 4 px-based scale in the Tailwind token block.

| Token | Value | Use |
|---|---:|---|
| `space-1` | 4 px | Icon/text gap |
| `space-2` | 8 px | Chip padding and tight gaps |
| `space-3` | 12 px | Form field spacing |
| `space-4` | 16 px | Card padding |
| `space-5` | 20 px | Section spacing |
| `space-6` | 24 px | Page block spacing |
| `space-8` | 32 px | Major section spacing |
| `space-10` | 40 px | Landing sections |
| `space-12` | 48 px | Large vertical rhythm |
| `space-16` | 64 px | Hero and landing separation |

Spacing rules:

- Use multiples of 4 px.
- Keep consistent card padding: 16–24 px.
- Keep form field vertical spacing at 12–16 px.
- Use 24 px between dashboard cards on desktop.
- Use 16 px between stacked cards on mobile.

---

## 13. Layout system

Desktop layout:

- Left sidebar navigation.
- Top header with page title, guest/account status and primary action.
- Content area with maximum width around 1200–1400 px.
- 12-column conceptual grid.
- Cards typically span 3, 4, 6 or 12 columns.

Tablet layout:

- Collapsible or icon-only sidebar.
- Two-column grids where useful.
- Forms may use two columns for short fields.

Mobile layout:

- Single-column content.
- Bottom navigation or top app bar with menu.
- Sticky primary action where useful.
- Cards stacked vertically.

Page structure:

1. `AppShell`
2. `PageHeader`
3. Primary content region
4. Supporting cards or tables
5. Feedback area for alerts/toasts

---

## 14. Responsive breakpoints

| Breakpoint | Width | Layout behaviour |
|---|---:|---|
| `sm` | 640 px | Small phones and large phones landscape |
| `md` | 768 px | Tablets; two-column forms may appear |
| `lg` | 1024 px | Desktop sidebar appears |
| `xl` | 1280 px | Full dashboard grid |
| `2xl` | 1536 px | Wide desktop, constrained content width |

Rules:

- Design mobile first.
- Do not rely on hover for essential actions.
- Collapse dense tables into cards on small screens.
- Keep primary budget/nutrition numbers visible without horizontal scrolling.
- Test every page at 375 px, 768 px and 1280 px widths where practical.

---

## 15. Border-radius scale

| Token | Value | Use |
|---|---:|---|
| `rounded-sm` | 6 px | Inputs, small badges |
| `rounded-md` | 10 px | Buttons, chips |
| `rounded-lg` | 14 px | Cards |
| `rounded-xl` | 20 px | Dialogs, hero cards |
| `rounded-2xl` | 28 px | Large marketing panels |
| `rounded-full` | 9999 px | Pills, avatars, progress dots |

Rules:

- Use `rounded-lg` for most cards.
- Use `rounded-full` for status pills and avatars.
- Do not mix sharp and heavily rounded surfaces in the same component group.

---

## 16. Shadows

| Token | CSS value | Use |
|---|---|---|
| `shadow-none` | none | Flat secondary surfaces |
| `shadow-card` | soft small shadow | Standard cards |
| `shadow-raised` | medium soft shadow | Hover cards and dropdowns |
| `shadow-dialog` | strong soft shadow | Modals and popovers |

Rules:

- Use shadows to establish hierarchy, not decoration.
- Do not use heavy dark shadows.
- Interactive cards may move from `shadow-card` to `shadow-raised` on hover.
- Focus is shown with ring colour, not shadow.

---

## 17. Icons

Use **Lucide React** only.

| Context | Size | Stroke weight |
|---|---:|---:|
| Inline text | 14–16 px | 1.75–2 |
| Buttons | 16–18 px | 2 |
| Card headers | 20 px | 1.75–2 |
| Empty states | 32–48 px | 1.5–1.75 |

Icon rules:

- Use consistent icons for repeated concepts: leaf for nutrition, wallet for budget, calendar for planner, chef hat for cooking.
- Always label icon-only buttons with `aria-label`.
- Do not use emoji as functional interface icons.
- Do not use different icon libraries per feature.
- Pair status icons with text.

---

## 18. Buttons

Variants:

| Variant | Use | Style direction |
|---|---|---|
| Primary | Main action on the page | Forest green background, white text |
| Secondary | Alternative action | Mint/primary-100 background, dark green text |
| Outline | Lower-emphasis action | Transparent background, soft border |
| Ghost | Navigation or toolbar action | Transparent, subtle hover background |
| Accent | Special highlight | Lime background, dark ink text |
| Destructive | Delete or irreversible action | Danger red background |
| Link | Inline navigation | Primary green underlined on hover |

Sizes:

| Size | Height | Use |
|---|---:|---|
| Small | 32 px | Dense cards and tables |
| Medium | 40 px | Standard forms |
| Large | 48 px | Hero and primary actions |
| Icon | 36–40 px | Icon-only controls |

Button content:

- Use sentence case.
- Use a verb: “Generate recipe”, “Save plan”, “Add expense”.
- Use an icon only when it adds clarity.
- Show loading text such as “Generating…” during async work.

---

## 19. Inputs

Input rules:

- Every input must have a visible label.
- Placeholders are examples, not labels.
- Helper text appears below the input.
- Error text appears below the field with an error icon.
- Use `rounded-md`, 1 px border and 40 px height for standard inputs.
- Use 16 px font size on mobile to prevent zoom.
- Preserve entered values after validation failure.

Input states:

- Default: white surface, soft border.
- Hover: slightly stronger border.
- Focus: primary ring and darker border.
- Filled: value visible with clear label.
- Error: danger border, danger icon and message.
- Disabled: muted background, reduced opacity, not focusable.
- Loading: read-only with inline spinner if validation/search is running.

---

## 20. Selectors

Selector types:

- Select dropdown.
- Checkbox group for ingredients, allergies and preferences.
- Radio group for mutually exclusive choices.
- Switch for boolean settings.
- Chip selector for ingredients/tags.
- Segmented control for small fixed choices such as daily/weekly/monthly.

Rules:

- Selected state must use more than colour: checkmark, fill or border change.
- Checkbox/radio touch targets should be at least 44 px on mobile.
- Ingredient chips must support add and remove.
- Grouped selectors need a group label.
- Disabled options must explain why where possible.

---

## 21. Cards

Card structure:

- Header: title, optional icon and action.
- Content: primary data or form.
- Footer: secondary action or metadata.

Card rules:

- Use `bg-surface`, `border-border-soft`, `rounded-lg` and `shadow-card`.
- Use 16–24 px padding.
- Use `text-h3` for card titles.
- Use `text-caption` for metadata.
- Only interactive cards get hover and focus states.
- Do not make entire cards clickable if they contain nested buttons.

Examples:

- Recipe card.
- Stat card.
- Meal slot card.
- Student preset card.
- Dashboard chart card.

---

## 22. Modals

Use modals for:

- Confirming destructive actions.
- Guest-to-account migration consent.
- Important forms that need focus.
- Detailed recipe or meal edit views where a page would be excessive.

Rules:

- Use overlay with reduced opacity.
- Use `rounded-xl`, `shadow-dialog`.
- Trap focus inside the modal.
- Close with Escape and a visible close button.
- Confirm button uses primary or destructive variant depending on action.
- Never use a modal for routine navigation.
- Do not stack multiple modals.

---

## 23. Navigation

Navigation types:

- Public top navigation on welcome/login/signup.
- Sidebar navigation in the authenticated or guest app shell.
- Bottom navigation on mobile.
- In-page tabs for secondary navigation within a feature, where useful.

Rules:

- Active route uses primary green background tint, icon and text colour.
- Navigation labels stay consistent: Dashboard, Recipes, Budget, Nutrition, Meal Planner, Student Mode.
- Cook With Me is reached through a recipe, not a generic empty page.
- Navigation must work after direct refresh.
- No navigation item may be a placeholder.

---

## 24. Sidebar

Desktop sidebar:

| Element | Rule |
|---|---|
| Width | About 240–260 px |
| Background | White or primary-50 surface |
| Border | Right border using `border-soft` |
| Logo | BiteWise brand mark at top |
| Groups | Main features, then quick links |
| Active item | Primary-100 background, primary-800 text/icon |
| Hover | Canvas or primary-50 background |
| Collapsed state | Icon-only with tooltips |

Mobile:

- Replace sidebar with bottom navigation or a drawer.
- Keep no more than five primary bottom items.
- Put remaining routes in a “More” menu if needed.

---

## 25. Tables

Desktop table rules:

- Use sticky header for long tables.
- Use `border-soft` row dividers.
- Use subtle zebra striping only if it improves scanning.
- Align numeric columns right.
- Use tabular numerals.
- Show status badges instead of raw boolean values.
- Provide row actions in a consistent final column.

Mobile table rules:

- Convert rows into stacked cards.
- Keep label/value pairs readable.
- Avoid horizontal scrolling unless unavoidable.

Tables used for:

- Grocery list.
- Expense history.
- Nutrition history.
- Saved recipes.

---

## 26. Charts

Charts use Recharts and must show real data only.

Chart palette order:

1. `primary.800` — main series.
2. `secondary.lime` — secondary series.
3. `primary.600` — comparison series.
4. `warning.600` — budget threshold.
5. `danger.600` — over-budget series.

Rules:

- Use chart cards with title, subtitle and time range.
- Show units in axis labels or legend, for example RM or kcal.
- Use tooltips with clear labels.
- Avoid too many gridlines.
- Do not use gradients unless they improve readability.
- Provide an empty chart state when no data exists.
- Never display fake charts as real data.

---

## 27. Badges

Badge types:

| Type | Style | Example |
|---|---|---|
| Estimate | Warning background with text | `Estimated price` |
| Status | Semantic colour plus text | `Saved`, `Over budget`, `Completed` |
| Diet/allergy | Neutral or mint | `Vegetarian`, `Halal`, `Dairy-free` |
| Allergy danger | Danger background plus icon | `Contains peanut` |

Rules:

- Use short labels.
- Use icons where meaning improves safety.
- Use badges for honest, user-relevant distinctions only.
- Do not use badges as the only source of critical information.
- Source/provider badges (Gemini/Groq/library, Manual/Recipe) were removed from the UI on 2026-12-03: the `source` field stays in the API responses and persistence for labelled data, but the UI never shows provider labels.

---

## 28. Alerts

Alert variants:

| Variant | Use | Style |
|---|---|---|
| Info | Guidance or migration result notice | Info background, info icon |
| Success | Confirmed save/completion | Success background, check icon |
| Warning | Estimated price, nearing budget | Warning background, triangle icon |
| Error | Failed request, validation, over budget | Danger background, alert icon |

Rules:

- Include a title and message.
- Use plain language.
- Dismissible for non-critical alerts.
- Persistent inline alerts for form errors.
- Provide retry action for errors where possible.
- Never rely on colour alone.

---

## 29. Progress indicators

Types:

- Linear progress bar for budgets and macro targets.
- Circular progress ring for daily calories or meal completion.
- Step progress for Cook With Me.
- Checklist progress for cooking ingredients.

Rules:

- Always show numeric label, for example `RM 30 of RM 80`.
- Over-budget progress uses danger colour and explicit “Over budget” text.
- Macro progress uses semantic restraint; do not imply medical precision.
- Step progress shows current step and total steps.
- Use `aria-valuenow`, `aria-valuemin` and `aria-valuemax` where applicable.

---

## 30. Loading states

Loading patterns:

| Context | Pattern |
|---|---|
| Page load | Skeleton matching final layout |
| Button action | Inline spinner and loading label |
| Inline search | Small spinner or skeleton rows |
| Modal action | Disabled confirm button with spinner |
| Chart/data load | Placeholder card with skeleton bars |

Rules:

- Preserve layout to avoid jumping.
- Do not block the whole app for small actions.
- Show what is loading where possible.
- Disable duplicate submissions.
- Loading must be announced politely where appropriate.

---

## 31. Empty states

Every empty state must include:

1. Relevant icon or illustration.
2. Clear title.
3. Short explanation.
4. Primary next action.

Examples:

- No saved recipes: “Generate your first recipe”.
- No meal plan: “Plan your week”.
- No expense history: “Record your first purchase”.
- No food logs: “Log a meal you ate”.
- No dashboard data: “Start with a recipe or budget”.

Rules:

- Do not show fake sample data as real.
- Do not shame the user for missing data.
- Use friendly, practical language.

---

## 32. Error states

Error state elements:

- Plain-language title.
- Explanation of what failed.
- Safe cause where known, such as network unavailable.
- Retry button where meaningful.
- Alternative action where possible.

Examples:

- Recipe generation failed: “We couldn’t generate a recipe right now. Try again or use a saved recipe.”
- Storage unavailable: “Guest data cannot be saved in this browser session.”
- Permission denied: “You do not have access to this record.”
- Validation error: field-level message.

Rules:

- Do not expose stack traces.
- Do not blame the user.
- Do not silently fail.
- Preserve user input.

---

## 33. Success states

Success feedback:

- Use a short toast, alert or inline status.
- Confirm the specific action: “Recipe saved”, “Meal plan created”, “Expense recorded”.
- Use success colour and check icon.
- Provide “Undo” where practical for reversible actions.
- Do not over-celebrate routine actions.
- Do not show success if validation failed or persistence was not verified.

---

## 34. Accessibility rules

- Target WCAG AA contrast where practical.
- Use semantic HTML elements.
- Ensure all controls are keyboard reachable.
- Provide visible focus rings.
- Label icon-only controls with `aria-label`.
- Associate form errors with inputs using accessible descriptions.
- Use `aria-live` for async status messages.
- Do not communicate status by colour alone.
- Provide alt text for meaningful images.
- Keep touch targets at least 44 px on mobile.
- Respect reduced-motion preferences.
- Use readable font sizes.
- Ensure dialogs trap focus and can be closed by keyboard.
- Test critical journeys with keyboard-only navigation.

---

## 35. Mobile design rules

- Prioritise single-column layouts.
- Use bottom navigation or a drawer.
- Keep primary actions visible and reachable.
- Stack cards vertically.
- Convert tables to card lists.
- Use large touch targets.
- Avoid hover-dependent interactions.
- Use 16 px input font size to avoid browser zoom.
- Keep budget and calorie summaries above the fold where possible.
- Avoid dense charts; simplify series on small screens.
- Use skeleton loading rather than spinners that hide context.
- Keep allergy and budget warnings prominent.

---

## 36. Reusable component guidelines

### Shared component locations

| Folder | Contents |
|---|---|
| `src/components/ui` | shadcn/ui primitives |
| `src/components/common` | BiteWise shared components |
| `src/components/layout` | App shell, sidebar, header, navigation |
| Feature folders | Feature-specific compositions only |

### Shared components to build first

- `AppShell`
- `PageHeader`
- `Card`
- `StatCard`
- `Badge`
- `Alert`
- `Button`
- `Input`
- `Select`
- `CheckboxGroup`
- `Progress`
- `EmptyState`
- `LoadingState`
- `ErrorState`
- `SuccessToast`
- `ConfirmDialog`

### Component rules

- Use tokens instead of arbitrary hex values.
- Do not create one-off styles for a single feature.
- Compose feature components from shared primitives.
- Keep props typed with TypeScript.
- Prefer composition over large prop arrays.
- Keep state logic in hooks/services, not presentational components.
- Reuse the same badge labels across pages.
- Reuse the same empty/error/loading components everywhere.
- Any new shared pattern must be documented here.

### Required state contract for every interactive component

| State | Required behaviour |
|---|---|
| Hover | Subtle background, border or shadow change; no layout shift |
| Focus | Visible primary ring; keyboard focus must be obvious |
| Active | Stronger pressed state or selected indicator; not colour alone |
| Disabled | Non-interactive, muted style, clear reason where useful |
| Loading | Spinner/skeleton, duplicate submissions prevented, context preserved |
| Error | Field/alert-level danger message with icon and safe explanation |
| Success | Temporary visible confirmation using success token and clear text |

### Enforcement

Every BiteWise page must use this design system. Do not randomly choose different styles for individual features. If a new visual requirement appears, extend this document first, then implement the token or component consistently across the application.

---

## 37. Ask BiteWise assistant surfaces (Phase 7, 2026-12-03)

The assistant is a floating overlay surface, not a page. It reuses existing tokens exclusively and adds no new colours, radii or shadows.

### Floating button

- Circular 54 px button, `primary-800` fill, `primary-700` border, `lime` icon (sparkles), `shadow-dialog`.
- Pinned bottom-right (`right-4 bottom-4`) on every breakpoint; a small white label card with `shadow-raised` may sit above it on first visit.
- Accessible name: "Ask BiteWise" (visible label text, not icon-only).

### Panel — desktop (lg and up)

- Fixed bottom-right card: 380 px wide, 560 px tall, clamped to `calc(100dvh-2rem)`, `rounded-xl` (20 px), `shadow-dialog`, `border-soft` border, `surface` background.
- Header row: 34 px `primary-800` rounded avatar with lime sparkles icon, title (`h4` weight), caption subtitle, close button (28 px, `border-soft`, muted icon).

### Panel — mobile (below lg)

- Bottom sheet: pinned `inset-x-0 bottom-0`, full width, `rounded-t-xl` only, max height `85dvh`, internal scroll area.
- The header keeps a visible close affordance above the fold; the input stays pinned to the bottom so the on-screen keyboard does not cover it.
- Never overlaps the sticky app header (the sheet starts below the viewport top).

### Chat content

- Suggested starter questions: pill chips on `surface` with `border-strong` borders and `primary-700` text (`rounded-full`, `label` size).
- User messages: `primary-800` bubble, white text, `rounded-[14px]` with one 4 px corner.
- Assistant messages: `surface` bubble, `border-soft` border, `shadow-card`, `body-sm` text.
- Conversation background: `cream` (matches the page background so the panel feels native).
- A persistent footer disclaimer in `caption` size and `subtle` colour states that answers may be imperfect, that prices and nutrition are always labelled estimates, and that a built-in FAQ answers when the AI service is unavailable.

### Proposed-action confirmation card

- The most safety-relevant surface in the feature. Card with `border-strong` border, `rounded-lg`, `shadow-card`.
- Header strip: `warning-bg` background with `warning` text and an alert-circle icon: "Proposed action. Nothing is saved until you confirm."
- Body: key/value rows (`body-sm`): food and quantity, meal slot, date, and the catalogue-computed nutrition estimate labelled "estimate".
- Buttons: Confirm is the primary button (`primary-800`); Cancel is a neutral bordered button. Both are full-width-of-row and large enough for mobile thumbs.
- Footer note in `caption`/`subtle`: nutrition is calculated by the trusted BiteWise catalogue, never by the AI; the log can be deleted any time on the Nutrition page.
- Warning colour (not success) is deliberate: a pending confirmation is a caution state, not a completed one.

### Colour and copy rules

- No per-message provider badges (consistent with the 2026-12-03 UI cleanup: the `source` field stays in the API response but the UI does not label Gemini/Groq).
- The FAQ fallback answer renders as a normal assistant answer with no service-status prefix (user preference 2026-12-03); the API response's `source` field keeps the `faq-fallback` label for data-level honesty.
- All assistant copy is plain sentences without em-dashes, guarded by the copy scan test.

