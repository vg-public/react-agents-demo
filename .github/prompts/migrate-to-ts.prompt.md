---
description: "Convert a JavaScript (.jsx or .js) file to strict TypeScript (.tsx or .ts). Adds explicit types to all parameters and return values, splits props/types to a .types.ts file, replaces any with proper types, adds React.memo and displayName, and fixes relative imports to use path aliases."
agent: agent
argument-hint: "File path to migrate (e.g., src/components/UserCard/UserCard.jsx)"
---

Migrate this JavaScript file to strict TypeScript: **${input}**

Apply every migration step in order:

---

**Step 1 — Rename**
- `.jsx` → `.tsx` (React component files)
- `.js` → `.ts` (utilities, hooks, non-JSX files)

**Step 2 — Create `[Name].types.ts`**
- Extract all prop types into a `[Name]Props` interface in a sibling `.types.ts` file
- Type any local state, derived values, and function signatures
- No `any` — define proper interfaces for all shapes

**Step 3 — Type all functions**
- Add explicit types to every function parameter
- Add explicit return types to every function
- Async functions: `Promise<T>` return type
- Event handlers: `React.MouseEvent<HTMLButtonElement>`, `React.FormEvent<HTMLFormElement>`, etc.

**Step 4 — Eliminate `any`**
- Replace every `any` with `unknown` + type guard, a proper interface, or `as const`
- For API responses: define typed response interfaces in `.types.ts`

**Step 5 — Add `React.memo()` and `displayName`**
- Wrap the component with `React.memo()` if not already present
- Set `ComponentName.displayName = 'ComponentName'`

**Step 6 — Fix imports**
- Add `import type` for type-only imports
- Replace long relative paths (`../../..`) with configured path aliases (`@components/`, `@store/`, `@hooks/`, `@utils/`)
- Enforce import order: react → external → @spglobal → aliases → relative → type imports → styles

**Step 7 — Handle floating promises**
- Add `await` or `void` to any unhandled promise calls
- Async event handlers: `const handleClick = async (): Promise<void> => {}`

**Step 8 — Verify strict compatibility**
- No implicit `any` remaining
- No missing null checks (where `strictNullChecks` would flag them)
- No untyped destructuring

---

Output both:
- The migrated `.tsx`/`.ts` file with full content
- The new `.types.ts` file with full content

Flag any types that require domain knowledge to define (e.g., API response shapes) and suggest placeholder interfaces with comments.
