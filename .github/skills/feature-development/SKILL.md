---
name: feature-development
description: "Build a complete application feature end-to-end. Use when developing a new feature that requires a React component, Redux Toolkit state slice, RTK Query API endpoints, and full test coverage. Follows the complete workflow: types → component → Redux slice → RTK Query endpoints → tests → accessibility review."
argument-hint: "Feature name and description (e.g., UserProfile — display and edit the current user's profile)"
---

# Feature Development Skill

## What This Skill Delivers
A complete, production-ready feature:
- React component bundle — `.tsx`, `.types.ts`, `.module.scss`, `tests/`
- Redux Toolkit slice — state + actions + selectors + `store.ts` registration
- RTK Query endpoints — injected into `apiSlice`, typed generics, hooks exported
- Full test suite — component, slice, and API layer tests
- Accessibility compliance — WCAG 2.1 AA reviewed via the Step 7 checklist and eslint-plugin-jsx-a11y static analysis (note: checklist covers core WCAG requirements; runtime testing with screen readers is recommended for full compliance)

---

## Procedure

### Step 1 — Feature Planning
1. **Read `.github/skills/feature-development/example/`** — examine all 8 reference files before starting; they show the exact expected output shape (types → component → slice → API slice → tests). If the example directory is missing or contains fewer than 8 files, proceed using the type and structural rules defined in this prompt as the sole reference and note the missing examples in the Output Summary.
2. Define the feature name, component props, state shape, and API endpoints needed
3. Read `src/store/store.ts` — understand current state shape and registered slices
4. Read `src/store/apiSlice.ts` — confirm base API config and existing `tagTypes`
5. Search `src/components/` — find any reusable components (buttons, inputs, layouts)

### Step 2 — Define All Types First
Create type files before any implementation:
- `src/components/[Feature]/[Feature].types.ts` — `[Feature]Props` interface
- `src/store/[feature]/[feature]Slice.types.ts` — state interface + payload types
- `src/store/[feature]/[feature]ApiSlice.types.ts` — request + response interfaces

### Step 3 — Build the Component
Create `src/components/[Feature]/[Feature].tsx`:
- `FC<[Feature]Props>` with `React.memo()` and `displayName`
- `data-testid` on root element and all interactive children
- Use RTK Query hooks for server data fetching
- Use `useAppSelector`/`useAppDispatch` for local Redux state
- Named export only, no default export

Create `src/components/[Feature]/[Feature].module.scss`:
- Kebab-case class names only
- No inline styles, no `!important`
- SCSS variables and nesting for clean structure

### Step 4 — Build the Redux Slice
**Conditional:** If the feature has no local client state beyond what RTK Query manages (pure server-driven UI), omit this step and skip to Step 5. Note the omission in the Output Summary.

Create `src/store/[feature]/[feature]Slice.ts`:
- `createSlice` with `PayloadAction<T>` on all reducers
- Named `selectX` selectors exported
- `reset[Feature]` action always included

Edit `src/store/store.ts`:
- Import and register the new slice reducer
- Confirm `apiSlice.middleware` and `setupListeners` are present

### Step 5 — Build RTK Query Endpoints
Create `src/store/[feature]/[feature]ApiSlice.ts`:
- `apiSlice.injectEndpoints({ overrideExisting: false })`
- **For each endpoint, apply this checklist mechanically:**
  ```
  // ✅ typed generics (build.query<Response, Request>)
  // ✅ Method enum for HTTP verb
  // ✅ transformResponse
  // ✅ transformErrorResponse
  // ✅ providesTags (queries) / invalidatesTags (mutations)
  // ✅ export useXQuery, useLazyXQuery, and useXMutation hooks
  ```

Edit `src/store/apiSlice.ts`:
- Before adding tag types, check the existing `tagTypes` array for duplicates. If a matching tag already exists, reuse it and do not add a duplicate.

### Step 6 — Write Tests

**Component tests** (`tests/[Feature].test.tsx`):
- `renderWithProvider` wrapper
- Typed `jest.mock()` for RTK Query hooks
- `userEvent` for interactions
- Coverage target: ≥ 80% line coverage and ≥ 75% branch coverage

**Slice tests** (`tests/[feature]Slice.test.ts`):
- Pure reducer tests (no store required)
- Selector tests against mock `RootState`
- Coverage target: ≥ 80% line coverage and ≥ 75% branch coverage

**API tests** (`tests/[feature]ApiSlice.test.ts`):
- Typed mock hooks via `jest.mocked()`
- Cover: loading, success, and error states
- Coverage target: ≥ 80% line coverage and ≥ 75% branch coverage

### Step 7 — Accessibility Check
Review the component against WCAG 2.1 AA:
- [ ] Semantic HTML — no `<div onClick>` patterns
- [ ] All interactive elements have accessible names (`aria-label` or visible `<label>`)
- [ ] All form inputs have associated `<label htmlFor>`
- [ ] `data-testid` values are kebab-case
- [ ] Icon-only buttons have `aria-label`

### Step 8 — Final Checklist
- [ ] All 4 component files created
- [ ] Redux slice registered in `store.ts`
- [ ] API tag types registered in `apiSlice.ts`
- [ ] No `any` anywhere in the feature
- [ ] Import order correct in all files
- [ ] All tests pass
- [ ] `data-testid` on interactive elements
- [ ] No inline styles

---

## Output Summary

List every file created with its path. Report test coverage and any open issues requiring follow-up.
