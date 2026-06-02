---
description: "Scaffold a complete React component bundle: .tsx functional component with React.memo, .types.ts props interface, .module.scss SCSS styles, and tests/[Name].test.tsx RTL test file. Enforces data-testid, named exports, CSS Modules, and renderWithProvider."
agent: agent
argument-hint: "ComponentName [optional: describe props and purpose]"
---

Create a complete React component bundle for: **${input}**

Deliver all 4 files following project standards:

---

**1. `src/components/[Name]/[Name].types.ts`**
- `[Name]Props` interface with required props first, optional last
- Any component-local enums or sub-interfaces
- No `any` — all types explicit

**2. `src/components/[Name]/[Name].tsx`**
- `FC<[Name]Props>` wrapped in `React.memo()`
- `[Name].displayName = '[Name]'` set
- Named export only — `export { [Name] }`; no default export
- `data-testid` on the root element and every interactive child
- Import order: react → classnames → aliases → types → styles
- No `any`, no inline styles

**3. `src/components/[Name]/[Name].module.scss`**
- Root block: `.{kebab-name}` matching the root element's class
- Modifier classes: `.{name}--{state}` for variants
- kebab-case only — no camelCase class names
- No inline styles, no `!important`

**4. `src/components/[Name]/tests/[Name].test.tsx`**
- Import `renderWithProvider` from `@utils/test-utils`
- AAA pattern (Arrange / Act / Assert)
- Tests covering: renders correctly, required props display, optional props, user interactions (if any)
- Query priority: `getByRole` → `getByLabelText` → `getByText` → `getByTestId`
- Use `userEvent` (not `fireEvent`) for interactions
- Typed `jest.fn()` for callback props

Create all files in `src/components/[Name]/` — create the directory if needed.
