---
description: "Perform a structured code review of a React component or feature. Checks TypeScript strictness (no any), import order, naming conventions, RTK Query patterns, accessibility, test coverage, and all project coding standards."
agent: agent
argument-hint: "Component name, file path, or feature name to review"
---

Perform a comprehensive code review of: **${input}**

Check each category and report every finding as **CRITICAL**, **MAJOR**, or **MINOR**:

---

**TypeScript**
- [ ] No `any` anywhere in the file
- [ ] All function parameters have explicit types
- [ ] All functions have explicit return types
- [ ] Types are co-located in `.types.ts` — not inlined in `.tsx`
- [ ] No unguarded `!` non-null assertions

**Imports**
- [ ] Order: react → external → @spglobal → aliases → relative → type imports → styles
- [ ] Path aliases used (`@components/`, `@store/`, `@hooks/`) — no long relative paths
- [ ] No unused imports

**React Conventions**
- [ ] Functional component with `React.memo()`
- [ ] `displayName` set on the memoized component
- [ ] Named export only — no default export
- [ ] `data-testid` on all interactive and meaningful elements
- [ ] No inline styles (`style={{ ... }}`)
- [ ] Props interface defined in `.types.ts`

**State and API**
- [ ] `useAppDispatch`/`useAppSelector` used — not raw `useDispatch`/`useSelector`
- [ ] RTK Query: `Method` enum, typed generics `build.query<R,Req>`, `transformResponse`, `providesTags`
- [ ] `overrideExisting: false` on all `injectEndpoints` calls
- [ ] Both `useXQuery` and `useLazyXQuery` exported per query
- [ ] Floating promises handled with `await` or `void`

**Accessibility**
- [ ] Semantic HTML — no `<div onClick>` patterns
- [ ] All interactive elements have accessible names
- [ ] `data-testid` values are kebab-case and descriptive

**Tests**
- [ ] `tests/` folder exists adjacent to the source file
- [ ] `renderWithProvider` used for component tests
- [ ] Typed `jest.mock()` for RTK Query hooks — no `any` in mocks
- [ ] No `fireEvent` — `userEvent` only
- [ ] Coverage ≥ 80% overall; ≥ 90% for store/hooks

---

Output format:
```
## Review: [filename]

### PASS ✓
- [passing items]

### ISSUES ✗
- [CRITICAL|MAJOR|MINOR] [category]: description (line reference if possible)

### Verdict: APPROVE | REQUEST CHANGES | BLOCK
```
