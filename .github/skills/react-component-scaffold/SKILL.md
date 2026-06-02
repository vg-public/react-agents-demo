---
name: react-component-scaffold
description: "Scaffold a complete React component from scratch. Use when creating a new component with its full 4-file bundle (TSX + types + SCSS + tests). Optionally includes a Redux slice (--with-slice) or RTK Query endpoint (--with-api). Follows all project conventions: React.memo, data-testid, CSS Modules with SCSS, TypeScript strict, renderWithProvider tests."
argument-hint: "ComponentName [--with-slice] [--with-api]"
---

# React Component Scaffold

## What This Skill Delivers
A complete, standards-compliant React component bundle:
- `[Name].tsx` — functional component with `React.memo()`, `displayName`, `data-testid`
- `[Name].types.ts` — `[Name]Props` interface and local types
- `[Name].module.scss` — SCSS module with kebab-case classes
- `tests/[Name].test.tsx` — RTL tests via `renderWithProvider`

Optional extras (pass flags to enable):
- `--with-slice` → `[feature]Slice.ts` + `[feature]Slice.types.ts` + `store.ts` registration
- `--with-api` → `[feature]ApiSlice.ts` + `[feature]ApiSlice.types.ts` + `apiSlice.ts` tag types

**Naming convention for `[feature]`:** Derive it by converting `ComponentName` to camelCase with the first letter lowercased (e.g., `UserProfile` → `userProfile`, `ShoppingCart` → `shoppingCart`).

---

## Procedure

### Step 1 — Gather Context
1. **Verify reference files exist:** Check that `.github/skills/feature-development/example/UserProfile.tsx` and `example/UserProfile.types.ts` are present. If either is missing, halt and notify the user: "Canonical reference files are missing at the expected paths. Please verify the repository structure before proceeding."
2. **Read canonical references:** Use `UserProfile.tsx` and `UserProfile.types.ts` as the canonical reference for component conventions (React.memo, displayName, discriminated union render, exhaustive switch, data-testid, import order)
3. **Check for existing target:** Before creating any files, verify whether `src/components/[Name]/` already exists. If it does, stop and ask the user whether to overwrite, merge, or abort.
4. **Search for secondary references:** Search `src/components/` for any existing component that shares a domain name, prop pattern, or feature area with `[Name]`. If one is found, note which file was used as secondary reference. If none is found, rely solely on the UserProfile example.
5. If `--with-api`: read `src/store/apiSlice.ts` for base query config and existing tag types
6. If `--with-slice`: read `src/store/store.ts` for current slice registrations

### Step 2 — Create Types File
Create `src/components/[Name]/[Name].types.ts`:
- `[Name]Props` interface — required props first, optional last
- Any local enums or sub-interfaces the component needs
- No `any`

### Step 3 — Create Component
Create `src/components/[Name]/[Name].tsx`:
- `FC<[Name]Props>` wrapped in `React.memo()`
- Named export: `export { [Name] }`
- `[Name].displayName = '[Name]'`
- `data-testid` on root element and all interactive children
- Import order enforced: react → classnames → aliases → types → styles
- No `any`, no inline styles

### Step 4 — Create SCSS Module
Create `src/components/[Name]/[Name].module.scss`:
- Root block: `.{kebab-name}` matching the component's root element class
- Child elements: `&__element` BEM notation
- State modifiers: `&--modifier`
- No inline styles, no `!important`

### Step 5 — Create Tests
Create `src/components/[Name]/tests/[Name].test.tsx`:
- `renderWithProvider` from `@utils/test-utils`
- AAA pattern; `userEvent` for interactions (never `fireEvent`)
- Tests: renders correctly, props displayed, user interactions, edge cases
- Query priority: `getByRole` → `getByLabelText` → `getByText` → `getByTestId`

### Step 6 — Redux Slice (if `--with-slice`)
1. Create `src/store/[feature]/[feature]Slice.types.ts` — state interface + payload types
2. Create `src/store/[feature]/[feature]Slice.ts` — `createSlice` + typed selectors
3. Edit `src/store/store.ts` — register the new slice reducer. Make all required changes (slice registration and any apiSlice.middleware/setupListeners additions) in a single edit pass.
4. If `apiSlice.middleware` or `setupListeners` are absent from `store.ts`, add them in the correct position and note the change in your output.

### Step 7 — RTK Query Endpoints (if `--with-api`)
**Important:** If both `--with-slice` and `--with-api` are passed, complete Step 6 in full before beginning this step.
1. Create `src/store/[feature]/[feature]ApiSlice.types.ts` — request/response interfaces
2. Create `src/store/[feature]/[feature]ApiSlice.ts` — `injectEndpoints` with `overrideExisting: false`, typed generics, `Method` enum, `transformResponse`, `providesTags`/`invalidatesTags`, export `useXQuery` + `useLazyXQuery`
3. Add new tag types to `src/store/apiSlice.ts` `tagTypes` array

### Step 8 — Verify
Confirm all created files satisfy:
- [ ] 4-file component bundle complete
- [ ] No TypeScript errors (check import paths, alias resolution, types)
- [ ] `data-testid` present on root and interactive elements
- [ ] `React.memo()` applied with `displayName`
- [ ] `tests/` folder adjacent to source files
- [ ] SCSS uses kebab-case classes only
- [ ] No `any` in any created file
