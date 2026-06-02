---
name: scss-theme
description: "Extract scattered hardcoded values from all .module.scss files into a centralized design token system. Creates src/styles/_tokens.scss with CSS custom properties + SCSS variables, generates typed .d.ts declarations, replaces literal values across component SCSS files, and creates a src/styles/index.scss barrel. Use when the codebase has grown past its first few components and you see repeated hex colors, magic spacing values, or inconsistent border-radius."
argument-hint: "Optional scope: full (all component SCSS files) or a comma-separated list of component names to tokenize first (e.g., 'UserCard, ProductList')"
---

# SCSS Theme — Design Token Extraction

## What This Skill Does
1. **Discovers** hardcoded values across all `.module.scss` files (hex colors, px spacing, border-radius, box-shadow, font sizes)
2. **Creates** `src/styles/_tokens.scss` — a single source of truth as CSS custom properties (`var(--color-primary)`) backed by SCSS variables (`$color-primary`)
3. **Creates** `src/styles/_tokens.scss.d.ts` — TypeScript declarations for typed consumption
4. **Replaces** every discovered literal with the corresponding SCSS variable in component files
5. **Creates** `src/styles/index.scss` — barrel that forwards all partials

---

## Constraints
- NEVER add `!important` — fix specificity by restructuring selectors
- NEVER add inline styles (`style={{ ... }}`) — all styles must live in `.module.scss` files
- NEVER define the same value in two places — one token, used everywhere
- ALWAYS name class names in kebab-case — never camelCase or PascalCase
- ALWAYS prefix SCSS variables with the category: `$color-`, `$spacing-`, `$radius-`, `$shadow-`, `$font-size-`
- ALWAYS back each SCSS variable with a CSS custom property so values are runtime-overridable
- ALWAYS generate `.scss.d.ts` declarations when new SCSS variables are added
- NEVER delete a `.module.scss` file during this process — only edit values in place

---

## Procedure

### Step 1 — Discover Hardcoded Values
Run the following searches across all `.module.scss` files:

```bash
# Hardcoded hex colors
grep -rn "#[0-9a-fA-F]\{3,6\}" src --include="*.scss"

# Hardcoded rgb/rgba
grep -rn "rgb(" src --include="*.scss"

# Magic px spacing (flag values not divisible by 4 or obvious outliers)
grep -rn "[0-9]\+px" src --include="*.scss"

# Border radius
grep -rn "border-radius:" src --include="*.scss"

# Box shadows
grep -rn "box-shadow:" src --include="*.scss"

# Font sizes
grep -rn "font-size:" src --include="*.scss"
```

Collect all results into a candidate token list. Group by category:
- **Colors** — backgrounds, text, borders, interactive states
- **Spacing** — margin, padding, gap values
- **Radius** — border-radius values
- **Shadows** — box-shadow values
- **Typography** — font-size, font-weight, line-height

### Step 2 — Create the Token File
Create `src/styles/_tokens.scss`:

```scss
// ─────────────────────────────────────────────────────────────────────────────
// Design Tokens — Single source of truth for all visual constants.
//
// Pattern: CSS custom property (runtime-overridable) backed by SCSS variable.
//   CSS var:   var(--color-primary)     ← use in component .module.scss
//   SCSS var:  $color-primary           ← define here, forward via :root
//
// Import this file first in src/styles/index.scss — never import it directly
// in component files. Use the path alias @root/styles/tokens.scss if needed.
// ─────────────────────────────────────────────────────────────────────────────

// ── Color palette ─────────────────────────────────────────────────────────────
$color-primary:          #0057b8;
$color-primary-hover:    #004494;
$color-primary-active:   #003370;

$color-secondary:        #6c757d;
$color-secondary-hover:  #5a6268;

$color-success:          #28a745;
$color-warning:          #ffc107;
$color-danger:           #dc3545;
$color-info:             #17a2b8;

$color-text-primary:     #212529;
$color-text-secondary:   #6c757d;
$color-text-disabled:    #adb5bd;
$color-text-inverse:     #ffffff;

$color-bg-primary:       #ffffff;
$color-bg-secondary:     #f8f9fa;
$color-bg-tertiary:      #e9ecef;
$color-bg-overlay:       rgba(0, 0, 0, 0.5);

$color-border-default:   #dee2e6;
$color-border-focus:     #80bdff;
$color-border-error:     #dc3545;

// ── Spacing scale (4 px base unit) ────────────────────────────────────────────
// Named by multiplier: $spacing-1 = 4px, $spacing-2 = 8px, …
$spacing-1:   4px;
$spacing-2:   8px;
$spacing-3:  12px;
$spacing-4:  16px;
$spacing-5:  20px;
$spacing-6:  24px;
$spacing-8:  32px;
$spacing-10: 40px;
$spacing-12: 48px;
$spacing-16: 64px;

// ── Border radius ──────────────────────────────────────────────────────────────
$radius-sm:   4px;
$radius-md:   8px;
$radius-lg:  12px;
$radius-xl:  16px;
$radius-full: 9999px;  // pill shape

// ── Box shadows ───────────────────────────────────────────────────────────────
$shadow-sm:  0 1px 2px rgba(0, 0, 0, 0.05);
$shadow-md:  0 4px 6px rgba(0, 0, 0, 0.1);
$shadow-lg:  0 10px 15px rgba(0, 0, 0, 0.1);
$shadow-xl:  0 20px 25px rgba(0, 0, 0, 0.15);

// ── Typography ────────────────────────────────────────────────────────────────
$font-size-xs:   0.75rem;   //  12px
$font-size-sm:   0.875rem;  //  14px
$font-size-base: 1rem;      //  16px
$font-size-lg:   1.125rem;  //  18px
$font-size-xl:   1.25rem;   //  20px
$font-size-2xl:  1.5rem;    //  24px
$font-size-3xl:  1.875rem;  //  30px

$font-weight-regular: 400;
$font-weight-medium:  500;
$font-weight-semibold: 600;
$font-weight-bold:    700;

$line-height-tight:  1.25;
$line-height-base:   1.5;
$line-height-loose:  1.75;

// ── Z-index scale ─────────────────────────────────────────────────────────────
$z-index-dropdown:  1000;
$z-index-sticky:    1020;
$z-index-fixed:     1030;
$z-index-modal:     1050;
$z-index-tooltip:   1070;

// ── Transition ────────────────────────────────────────────────────────────────
$transition-fast:   150ms ease-in-out;
$transition-base:   250ms ease-in-out;
$transition-slow:   400ms ease-in-out;

// ── Forward as CSS custom properties on :root ─────────────────────────────────
// Declare CSS vars from SCSS vars so they can be overridden at runtime
// (e.g., dark-mode theme swap via JS class toggle on <html>).
:root {
  // Colors
  --color-primary:          #{$color-primary};
  --color-primary-hover:    #{$color-primary-hover};
  --color-primary-active:   #{$color-primary-active};
  --color-secondary:        #{$color-secondary};
  --color-success:          #{$color-success};
  --color-warning:          #{$color-warning};
  --color-danger:           #{$color-danger};
  --color-info:             #{$color-info};

  --color-text-primary:     #{$color-text-primary};
  --color-text-secondary:   #{$color-text-secondary};
  --color-text-disabled:    #{$color-text-disabled};
  --color-text-inverse:     #{$color-text-inverse};

  --color-bg-primary:       #{$color-bg-primary};
  --color-bg-secondary:     #{$color-bg-secondary};
  --color-bg-tertiary:      #{$color-bg-tertiary};

  --color-border-default:   #{$color-border-default};
  --color-border-focus:     #{$color-border-focus};
  --color-border-error:     #{$color-border-error};

  // Spacing
  --spacing-1:  #{$spacing-1};
  --spacing-2:  #{$spacing-2};
  --spacing-3:  #{$spacing-3};
  --spacing-4:  #{$spacing-4};
  --spacing-5:  #{$spacing-5};
  --spacing-6:  #{$spacing-6};
  --spacing-8:  #{$spacing-8};

  // Radius
  --radius-sm:   #{$radius-sm};
  --radius-md:   #{$radius-md};
  --radius-lg:   #{$radius-lg};
  --radius-full: #{$radius-full};

  // Shadows
  --shadow-sm:  #{$shadow-sm};
  --shadow-md:  #{$shadow-md};
  --shadow-lg:  #{$shadow-lg};

  // Typography
  --font-size-xs:   #{$font-size-xs};
  --font-size-sm:   #{$font-size-sm};
  --font-size-base: #{$font-size-base};
  --font-size-lg:   #{$font-size-lg};
  --font-size-xl:   #{$font-size-xl};

  // Transitions
  --transition-fast: #{$transition-fast};
  --transition-base: #{$transition-base};
}
```

### Step 3 — Create TypeScript Declarations
Create `src/styles/_tokens.scss.d.ts`:

```typescript
// Auto-generated — do not edit manually.
// Regenerate after modifying _tokens.scss.
declare const tokens: {
  // Colors
  readonly colorPrimary: string;
  readonly colorPrimaryHover: string;
  readonly colorPrimaryActive: string;
  readonly colorSecondary: string;
  readonly colorSuccess: string;
  readonly colorWarning: string;
  readonly colorDanger: string;
  readonly colorInfo: string;

  readonly colorTextPrimary: string;
  readonly colorTextSecondary: string;
  readonly colorTextDisabled: string;
  readonly colorTextInverse: string;

  readonly colorBgPrimary: string;
  readonly colorBgSecondary: string;
  readonly colorBgTertiary: string;

  readonly colorBorderDefault: string;
  readonly colorBorderFocus: string;
  readonly colorBorderError: string;

  // Spacing
  readonly spacing1: string;
  readonly spacing2: string;
  readonly spacing3: string;
  readonly spacing4: string;
  readonly spacing5: string;
  readonly spacing6: string;
  readonly spacing8: string;

  // Radius
  readonly radiusSm: string;
  readonly radiusMd: string;
  readonly radiusLg: string;
  readonly radiusFull: string;

  // Shadows
  readonly shadowSm: string;
  readonly shadowMd: string;
  readonly shadowLg: string;

  // Typography
  readonly fontSizeXs: string;
  readonly fontSizeSm: string;
  readonly fontSizeBase: string;
  readonly fontSizeLg: string;
  readonly fontSizeXl: string;

  // Transitions
  readonly transitionFast: string;
  readonly transitionBase: string;
};
export default tokens;
```

### Step 4 — Replace Literal Values in Component SCSS Files
For each `.module.scss` file that had hardcoded values, replace literals with SCSS variables.

**Before** (hardcoded literal):
```scss
// UserCard.module.scss
.user-card {
  background-color: #ffffff;
  border: 1px solid #dee2e6;
  border-radius: 8px;
  padding: 16px;
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
  font-size: 1rem;
  transition: box-shadow 250ms ease-in-out;
}

.user-card__name {
  color: #212529;
  font-weight: 600;
  font-size: 1.125rem;
}

.user-card--highlighted {
  border-color: #0057b8;
  box-shadow: 0 10px 15px rgba(0, 0, 0, 0.1);
}

.action-button {
  background-color: #0057b8;
  color: #ffffff;
  border-radius: 4px;
  padding: 8px 16px;
  font-size: 0.875rem;
  transition: background-color 250ms ease-in-out;

  &:hover {
    background-color: #004494;
  }

  &:active {
    background-color: #003370;
  }

  &--disabled {
    background-color: #adb5bd;
    cursor: not-allowed;
  }
}
```

**After** (SCSS variables from `_tokens.scss`):
```scss
// UserCard.module.scss
// Import tokens — only import _tokens.scss once, through src/styles/index.scss
@use '../styles/tokens' as t;

.user-card {
  background-color: t.$color-bg-primary;
  border: 1px solid t.$color-border-default;
  border-radius: t.$radius-md;
  padding: t.$spacing-4;
  box-shadow: t.$shadow-md;
  font-size: t.$font-size-base;
  transition: box-shadow t.$transition-base;
}

.user-card__name {
  color: t.$color-text-primary;
  font-weight: t.$font-weight-semibold;
  font-size: t.$font-size-lg;
}

.user-card--highlighted {
  border-color: t.$color-primary;
  box-shadow: t.$shadow-lg;
}

.action-button {
  background-color: t.$color-primary;
  color: t.$color-text-inverse;
  border-radius: t.$radius-sm;
  padding: t.$spacing-2 t.$spacing-4;
  font-size: t.$font-size-sm;
  transition: background-color t.$transition-base;

  &:hover {
    background-color: t.$color-primary-hover;
  }

  &:active {
    background-color: t.$color-primary-active;
  }

  &--disabled {
    background-color: t.$color-text-disabled;
    cursor: not-allowed;
  }
}
```

Rules when replacing:
- Use `@use '../styles/tokens' as t;` — always namespace as `t` to avoid collisions
- Match the correct token: `#dee2e6` → `t.$color-border-default`, `8px` → `t.$radius-md`
- If a value has no matching token yet, **add the token first** in `_tokens.scss`, then use it
- Never use CSS custom properties (`var(--color-primary)`) directly in SCSS — use the SCSS variable (`t.$color-primary`) which is backed by the custom property via `:root`

### Step 5 — Create the Styles Barrel
Create `src/styles/index.scss`:

```scss
// src/styles/index.scss
// ─────────────────────────────────────────────────────────────────────────────
// Global styles barrel — import this once in src/main.tsx (or App.tsx).
// Partials are forwarded so component SCSS files can @use this barrel.
// ─────────────────────────────────────────────────────────────────────────────

@use 'tokens';        // Design tokens + :root custom properties
@use 'reset';         // Optional: normalize/reset — create if not present
@use 'typography';    // Optional: global font-face, body defaults
```

Import in `src/main.tsx` (or `src/App.tsx`) — only once, globally:
```typescript
import '@root/styles/index.scss';
```

### Step 6 — Verify
After replacing all values, confirm:
- [ ] No hardcoded hex values remain in any `.module.scss` file: `grep -rn "#[0-9a-fA-F]\{3,6\}" src --include="*.scss"`
- [ ] No hardcoded `px` spacing values outside `_tokens.scss`: `grep -rn "[0-9]\+px" src --include="*.scss" --exclude="_tokens.scss"`
- [ ] No `!important` in any scss file: `grep -rn "!important" src --include="*.scss"`
- [ ] `_tokens.scss.d.ts` is up to date with all SCSS variable names
- [ ] `src/styles/index.scss` exists and is imported once globally
- [ ] All component `.module.scss` files use `@use '../styles/tokens' as t` — not `@import`
- [ ] No inline `style={{ ... }}` added to any TSX file during this process
- [ ] All class names in component SCSS files remain kebab-case after edits

---

## Token Naming Reference

| Category | SCSS variable pattern | CSS custom property pattern | Example |
|---|---|---|---|
| Color — brand | `$color-[name]` | `--color-[name]` | `$color-primary`, `--color-primary` |
| Color — semantic | `$color-[role]-[variant]` | `--color-[role]-[variant]` | `$color-text-primary`, `$color-bg-secondary` |
| Spacing | `$spacing-[multiplier]` | `--spacing-[multiplier]` | `$spacing-4` = 16px |
| Border radius | `$radius-[size]` | `--radius-[size]` | `$radius-md` = 8px |
| Shadow | `$shadow-[size]` | `--shadow-[size]` | `$shadow-md` |
| Font size | `$font-size-[size]` | `--font-size-[size]` | `$font-size-base` = 1rem |
| Font weight | `$font-weight-[name]` | — (no custom property needed) | `$font-weight-semibold` = 600 |
| Z-index | `$z-index-[context]` | — | `$z-index-modal` = 1050 |
| Transition | `$transition-[speed]` | `--transition-[speed]` | `$transition-base` |

---

## Dark Mode Extension (optional — do after base tokens are in place)

To add dark mode support without JavaScript, create `src/styles/_dark-tokens.scss`:

```scss
// Override CSS custom properties for dark mode
// Activated by adding class="dark" to <html> or via media query
@media (prefers-color-scheme: dark) {
  :root {
    --color-text-primary:   #f8f9fa;
    --color-text-secondary: #adb5bd;
    --color-bg-primary:     #212529;
    --color-bg-secondary:   #343a40;
    --color-border-default: #495057;
  }
}

// Manual toggle class (e.g., when user explicitly selects dark mode)
html.dark {
  --color-text-primary:   #f8f9fa;
  --color-text-secondary: #adb5bd;
  --color-bg-primary:     #212529;
  --color-bg-secondary:   #343a40;
  --color-border-default: #495057;
}
```

Component SCSS files **require no changes** — they already use `var(--color-...)` via the SCSS variable compile step, so the overrides apply automatically.
