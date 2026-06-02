---
description: "Audit and fix WCAG 2.1 AA accessibility violations in a React component. Checks semantic HTML, ARIA roles, keyboard navigation, form labels, focus management, and icon accessibility. Applies minimal targeted fixes without changing business logic or removing data-testid attributes."
agent: agent
argument-hint: "Component name or file path to audit (e.g., UserCard or src/components/UserCard/UserCard.tsx)"
---

Perform a WCAG 2.1 AA accessibility audit and fix all violations in: **${input}**

---

**Audit Checklist**:

1. **Semantic HTML** — `<button>` for actions, `<a href>` for links, landmark elements (`<nav>`, `<main>`, `<header>`)
2. **Form labels** — every `<input>` has `<label htmlFor>` or `aria-label`; error messages connected via `aria-describedby`
3. **Images and icons** — meaningful images have descriptive `alt`; decorative images have `alt=""` or `aria-hidden="true"`; SVG icons inside buttons have `aria-hidden="true"` on the SVG and `aria-label` on the button
4. **Keyboard navigation** — all interactive elements reachable by Tab; custom controls handle `Enter`/`Space`
5. **ARIA** — valid roles used; `aria-live="polite"` for dynamic content updates; no redundant ARIA on semantic elements
6. **Focus management** — modals trap focus while open; focus returns to the trigger element on close
7. **Color** — no information conveyed by color alone (pair with icon, text, or pattern)

---

**Fix Rules**:
- Replace `<div onClick>` with `<button type="button">` — never add `role="button"` to a div
- Do NOT remove `data-testid` attributes
- Do NOT change component business logic
- Do NOT introduce `any` types
- Make the minimum change needed for each violation

---

Report each violation as:
```
[WCAG Criterion] [Level A|AA] — description — file:line
Before: [code snippet]
After:  [fixed snippet]
```

Then provide the corrected file(s) with all fixes applied.
