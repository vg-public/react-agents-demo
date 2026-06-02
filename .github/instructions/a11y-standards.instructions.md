---
description: "Accessibility standards for React components. Use when auditing, fixing, or reviewing accessibility issues in components. Covers WCAG 2.1 AA, ARIA roles, semantic HTML, keyboard navigation, focus management, and data-testid naming conventions."
---

# Accessibility Standards — WCAG 2.1 AA

## Semantic HTML First
Use the correct semantic element before reaching for ARIA:
- Use `<button>` for clickable actions — never `<div onClick>`
- Use `<a href>` for navigation links — never `<span onClick>`
- Use `<nav>`, `<main>`, `<header>`, `<footer>`, `<aside>` for landmark regions
- Use `<ul>`/`<ol>`/`<li>` for lists
- Use `<table>` with `<th scope>` for tabular data

```tsx
// GOOD
<button type="button" onClick={handleDelete} aria-label="Delete user Alice">
  <DeleteIcon aria-hidden="true" />
</button>

// BAD
<div onClick={handleDelete} role="button">Delete</div>
```

## ARIA Rules
- `aria-label` or `aria-labelledby` required for all interactive elements without visible text
- `aria-describedby` for supplementary context (error messages, help text)
- `aria-live="polite"` for dynamic content updates — not `"assertive"` unless truly urgent
- `role` attribute only when a semantic HTML element cannot express the UI pattern
- `aria-hidden="true"` on purely decorative icons and images

## Keyboard Navigation
- All interactive elements must be reachable via Tab key
- Custom interactive elements must handle both `Enter` and `Space` key events
- `tabIndex={0}` only for elements that need to be focusable but are not natively focusable
- `tabIndex={-1}` only for programmatic focus (e.g., modal first element on open)
- Never use `tabIndex > 0`

## Focus Management
- Trap focus inside modals and drawers while open
- Return focus to the trigger element when a modal closes
- Skip links (`<a href="#main-content">Skip to main content</a>`) at the top of the page

## Color and Contrast
- Text contrast ratio ≥ 4.5:1 for normal text (WCAG AA)
- Text contrast ratio ≥ 3:1 for large text (18px+ or 14px+ bold)
- Never convey information by color alone — pair with icon, text, or pattern

## Images and Icons
- Meaningful images: `<img alt="Descriptive text about the image">`
- Decorative images: `<img alt="">` or `aria-hidden="true"`
- SVG icons inside buttons: `aria-label` on the `<button>`, `aria-hidden="true"` on the `<svg>`

## Forms
- Every input must have an associated `<label htmlFor="inputId">`
- Error messages must be connected via `aria-describedby`
- Required fields: `required` attribute + visible indicator + `aria-required="true"`

```tsx
<label htmlFor="email-input">Email address</label>
<input
  id="email-input"
  type="email"
  aria-required="true"
  aria-describedby="email-error"
/>
<span id="email-error" role="alert" aria-live="polite">
  {errorMessage}
</span>
```

## `data-testid` Naming Convention
All `data-testid` values must be kebab-case and descriptive:

```tsx
data-testid="user-card"              // container
data-testid="user-card-avatar"       // child element
data-testid="user-card-name"         // content element
data-testid="user-card-delete-btn"   // button
data-testid="user-form-email-input"  // form input
data-testid="user-form-error-msg"    // error message
```
