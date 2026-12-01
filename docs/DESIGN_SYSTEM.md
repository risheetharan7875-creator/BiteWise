# BiteWise Design System

Status: **Written**. Design tokens are **Adopted proposals** based on the project discussion and Master Prompt requirement to define a consistent brand. No UI is implemented yet.  
Last reviewed: 2026-12-01

## 1. Brand identity

Product name: **BiteWise**  
Tagline: **Eat Smart. Spend Less.**  
Personality: friendly, intelligent, practical, trustworthy and student-friendly.

The app should feel like a real consumer food-tech product, not a basic student CRUD assignment. It should communicate:

- Smart decision-making.
- Affordability without feeling cheap.
- Fresh food and balanced nutrition.
- Calm guidance rather than overwhelming data.
- Trust through clear estimates, sources and warnings.

### Brand direction

| Element | Decision | Status |
|---|---|---|
| Primary colour | Forest green | Adopted proposal |
| Secondary colour | Warm cream | Adopted proposal |
| Accent colour | Fresh lime | Adopted proposal |
| Visual metaphor | Leaf, bowl, plate, simple food geometry | Adopted proposal |
| Tone | Practical and encouraging | Adopted proposal |
| Imagery | Real food photography or simple original illustrations | Adopted proposal |

## 2. Colour tokens

These tokens should be mapped to Tailwind theme variables and shadcn/ui CSS variables.

### 2.1 Core palette

| Token | Hex | Use |
|---|---|---|
| `brand.primary` | `#1B4332` | Main buttons, primary navigation accent, headings |
| `brand.primaryHover` | `#163827` | Hover state for primary actions |
| `brand.secondary` | `#FFF8ED` | Warm page background and soft surfaces |
| `brand.accent` | `#A3E635` | Highlights, badges, small accents |
| `brand.accentHover` | `#8FCC28` | Hover state for accent elements |
| `ink.default` | `#17201B` | Primary text |
| `ink.muted` | `#66736B` | Secondary text |
| `surface.card` | `#FFFFFF` | Cards and dialogs |
| `surface.subtle` | `#F4F7F2` | Muted backgrounds and table stripes |
| `border.default` | `#DDE5DC` | Borders and dividers |
| `status.success` | `#2F7D4F` | Success messages |
| `status.warning` | `#B7791F` | Budget warnings and estimates |
| `status.danger` | `#B42318` | Errors and allergy warnings |
| `status.info` | `#2563EB` | Informational notes |

### 2.2 Usage rules

- Use forest green for primary actions and active navigation.
- Use lime sparingly for highlights; do not use it for body text.
- Use warm cream for page background, not for dense data surfaces.
- Use red/orange consistently for warnings and allergy-related information.
- Do not rely on colour alone; pair status colours with icons and text labels.

### 2.3 Proposed shadcn/ui variable mapping

```css
:root {
  --background: 60 100% 96%; /* warm cream approximation */
  --foreground: 150 20% 11%; /* ink */
  --card: 0 0% 100%;
  --card-foreground: 150 20% 11%;
  --popover: 0 0% 100%;
  --popover-foreground: 150 20% 11%;
  --primary: 151 43% 18%; /* forest green */
  --primary-foreground: 0 0% 100%;
  --secondary: 120 20% 95%;
  --secondary-foreground: 150 20% 11%;
  --muted: 120 20% 95%;
  --muted-foreground: 140 6% 43%;
  --accent: 84 78% 55%; /* lime */
  --accent-foreground: 150 25% 12%;
  --destructive: 4 70% 43%;
  --destructive-foreground: 0 0% 100%;
  --border: 120 15% 87%;
  --input: 120 15% 87%;
  --ring: 151 43% 18%;
  --radius: 0.875rem;
}
```

Exact HSL values should be verified for contrast during implementation.

## 3. Typography

| Role | Font | Size | Weight | Use |
|---|---|---|---|---|
| Display | Inter or system sans | 32–40 px | 700 | Landing hero, page titles |
| H1 | Inter or system sans | 28–32 px | 700 | Main page headings |
| H2 | Inter or system sans | 20–24 px | 650 | Section headings |
| H3 | Inter or system sans | 16–20 px | 600 | Card headings |
| Body | Inter or system sans | 14–16 px | 400 | Paragraphs and forms |
| Caption | Inter or system sans | 12–13 px | 500 | Metadata and labels |
| Numeric | Inter or system sans with tabular numerals | 14–28 px | 600–700 | Budget, price and nutrition values |

Typography rules:

- Use tabular numerals for money and nutrition numbers.
- Keep line length comfortable for body text.
- Avoid all-caps except short labels.
- Use sentence case for buttons and headings.

## 4. Spacing scale

Use a consistent 4px-based scale.

| Token | Value | Typical use |
|---|---|---|
| `space-1` | 4 px | Icon gaps |
| `space-2` | 8 px | Small gaps |
| `space-3` | 12 px | Form spacing |
| `space-4` | 16 px | Card padding |
| `space-5` | 20 px | Section spacing |
| `space-6` | 24 px | Page block spacing |
| `space-8` | 32 px | Major section spacing |
| `space-10` | 40 px | Landing sections |
| `space-12` | 48 px | Large vertical rhythm |

## 5. Radius, shadows and borders

| Token | Value | Use |
|---|---|---|
| `radius.sm` | 6 px | Inputs and small badges |
| `radius.md` | 10 px | Buttons and chips |
| `radius.lg` | 14 px | Cards |
| `radius.xl` | 20 px | Dialogs and hero cards |
| `radius.full` | 9999 px | Pills and avatars |
| `shadow.card` | subtle soft shadow | Cards |
| `shadow.dialog` | stronger soft shadow | Dialogs and popovers |

Border width should usually be 1px using `border.default`. Avoid heavy borders.

## 6. Layout system

### 6.1 Desktop

- Left sidebar for main navigation.
- Top header with page title, guest/account state and quick actions.
- Content area with max width around 1200–1400 px.
- Use a 12-column conceptual grid; cards typically span 3, 4, 6 or 12 columns.

### 6.2 Mobile

- Bottom navigation or top app bar with menu.
- Single-column content.
- Sticky primary actions where useful.
- Forms stacked vertically.
- Tables converted to cards where horizontal scrolling would be poor.

### 6.3 Main navigation

Planned primary routes:

- Dashboard
- Recipes
- Budget
- Nutrition
- Meal Planner
- Student Mode
- Cook With Me entry through selected recipe

Public routes:

- `/`
- `/login`
- `/signup`

## 7. Component system

### 7.1 Common components

| Component | Purpose |
|---|---|
| `AppShell` | Sidebar/header/content layout |
| `PageHeader` | Title, description and primary action |
| `Card` | Surface for related content |
| `StatCard` | Numeric summary with label and delta/context |
| `Badge` | Source, status, tag or dietary label |
| `Alert` | Info, success, warning and error feedback |
| `EmptyState` | No data with helpful next action |
| `LoadingState` | Skeleton or spinner with context |
| `ErrorState` | Failure explanation and retry action |
| `ConfirmDialog` | Destructive or important confirmation |
| `ProgressRing` | Daily goal or completion progress |
| `ProgressBar` | Linear progress for budgets or goals |

### 7.2 Form components

Built with React Hook Form and Zod, styled with shadcn/ui primitives:

- Input
- Textarea
- Select
- Checkbox group
- Radio group
- Switch
- Slider where useful
- Date picker or native date input
- FormField with inline validation message
- Ingredient selector with add/remove chips

Validation display rules:

- Show errors near the field.
- Use text plus icon, not red border alone.
- Preserve user input after validation failure.
- Disable submit only when appropriate; otherwise let Zod explain the issue.

### 7.3 Feature-specific components

| Area | Components |
|---|---|
| Recipes | RecipeCard, RecipeDetail, IngredientList, NutritionBreakdown, SourceBadge |
| Budget | BudgetSummary, GroceryList, PurchaseRow, BudgetWarning, SpendingChart |
| Nutrition | MacroProgress, FoodLogForm, DailySummary, NutritionTrendChart |
| Meal planner | WeekGrid, MealSlot, MealCard, ServingControl |
| Student mode | StudentPresetCard, EquipmentSelector, ExperienceSelector |
| Cooking | StepCard, IngredientChecklist, CookingTimer, CompletionScreen |
| Dashboard | DashboardOverview, QuickLinks, ChartCards |

## 8. Component states

Every interactive component should define these states:

| State | Requirement |
|---|---|
| Default | Normal usable state |
| Hover | Pointer feedback for actionable elements |
| Focus | Visible keyboard focus ring |
| Disabled | Clearly non-interactive with reason where useful |
| Loading | Shows progress without hiding the page context |
| Empty | Explains why and offers next action |
| Error | Plain-language error and retry where possible |
| Success | Confirms completed action |
| Offline/unavailable | Explains that guest storage or API is unavailable where relevant |

## 9. Data presentation rules

### Money

- Default currency: RM.
- Show currency explicitly: `RM 80.00`.
- Show “estimated” beside catalogue-derived prices.
- Show actual price separately from estimate.
- Always show remaining budget and whether it is negative.

### Nutrition

- Use units clearly: kcal, g.
- Label values as estimates.
- Show per serving and total where relevant.
- Do not imply medical precision.
- Include disclaimer where nutrition appears prominently.

### AI/fallback source

Use badges:

- `Gemini generated`
- `Fallback recipe`
- `Manual entry`
- `Reference estimate`

Never use vague labels like “smart suggestion” when the user needs to know the source.

### Dates

- Use a consistent human-readable date format.
- For grocery price estimates, show last-updated date where available.

## 10. Accessibility rules

- Meet WCAG AA contrast where practical.
- Use semantic HTML elements.
- Ensure all controls are keyboard reachable.
- Provide visible focus indicators.
- Label icon-only buttons with `aria-label`.
- Use `aria-live` for async status messages.
- Associate form errors with inputs.
- Do not use colour alone for warnings or status.
- Provide text alternatives for meaningful images.
- Keep touch targets comfortable on mobile.

## 11. Motion and feedback

- Use short transitions around 150–250 ms.
- Avoid large animations that slow down repeated flows.
- Respect reduced-motion preferences.
- Use toasts or alerts for small confirmations.
- Use dialogs for destructive or migration-related confirmation.
- Show immediate feedback for ingredient add/remove, checklist ticks and step navigation.

## 12. Imagery and iconography

- Use Lucide React icons consistently.
- Prefer simple food-related illustrations or original images.
- Avoid random stock-photo styles between pages.
- Do not use images that imply live price integration.
- If demo/sample imagery is used, label it as illustrative where needed.

## 13. Do not

- Do not randomly change colours between features.
- Do not use placeholder buttons.
- Do not present fake charts.
- Do not use misleading urgency or gamification that hides costs.
- Do not make allergy warnings subtle.
- Do not use dense dashboards on mobile without adaptation.
- Do not use AI-looking visual language that suggests certainty where data is estimated.

## 14. Implementation checklist

During UI implementation:

1. Add Tailwind theme tokens.
2. Map shadcn/ui CSS variables.
3. Build `AppShell` and navigation first.
4. Build shared card, badge, alert and state components.
5. Use `PageHeader` consistently.
6. Build feature components from shared primitives.
7. Verify desktop and mobile layouts.
8. Verify keyboard navigation.
9. Verify contrast.
10. Document any token changes here.
