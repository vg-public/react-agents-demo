---
description: "SCSS CSS Modules styling standards. Use when creating or editing .module.scss files, applying conditional classes, or reviewing component styles. Covers kebab-case naming, classnames usage, .scss.d.ts generation, and forbidden patterns."
applyTo: "**/*.module.scss"
---

# SCSS CSS Modules Standards

## File Naming
- All component style files must be named `[ComponentName].module.scss`
- Place alongside the component file: `UserCard.module.scss` next to `UserCard.tsx`

## Class Naming — kebab-case Required
All class names must be **kebab-case**. No camelCase, PascalCase, or snake_case.

```scss
// GOOD
.user-card { }
.user-card__name { }
.user-card--highlighted { }
.action-button { }
.action-button--disabled { }

// BAD
.userCard { }
.UserCard { }
.user_card { }
```

## Using in TypeScript

```typescript
import classNames from 'classnames';
import styles from './UserCard.module.scss';

// Simple class
<div className={styles['user-card']}>

// Conditional classes — always use classnames/clsx
<div className={classNames(styles['user-card'], {
  [styles['user-card--highlighted']]: isHighlighted,
  [styles['user-card--disabled']]: isDisabled,
})}>
```

## SCSS Type Declarations
Generate `.scss.d.ts` for every `.module.scss` so TypeScript knows the class names:

```typescript
// UserCard.module.scss.d.ts
declare const styles: {
  readonly 'user-card': string;
  readonly 'user-card__name': string;
  readonly 'user-card--highlighted': string;
};
export default styles;
```

## Forbidden Patterns
- **No inline styles**: `style={{ color: 'red' }}` — move all styles to `.module.scss`
- **No `!important`**: fix specificity by restructuring selectors
- **No global class names**: always scope styles to the module

## SCSS Features — Allowed

```scss
// Variables
$spacing-sm: 8px;
$spacing-md: 16px;

// Nesting (BEM-style)
.user-card {
  padding: $spacing-md;

  &__name {
    font-weight: 600;
  }

  &--highlighted {
    border: 2px solid var(--color-primary);
  }
}

// CSS custom properties for theming
.user-card {
  background: var(--color-surface);
  color: var(--color-text-primary);
}
```

## Composition

```scss
.button {
  composes: flex-center from '@styles/utilities.scss';
  padding: $spacing-sm $spacing-md;
}
```

## Anti-patterns
- Never use the `*` selector inside modules
- Never reference class names from other component modules directly
- Never put media query breakpoints inline — use SCSS mixins or variables
