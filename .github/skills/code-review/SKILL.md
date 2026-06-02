---
name: code-review
description: "Run a structured PR-scope code review across all files changed in the current branch. Uses git diff to identify changed files, classifies each by type (component/store/test/scss), applies the matching instruction checklist, and produces a findings report grouped by severity (CRITICAL / MAJOR / MINOR / INFO). Read-only — never edits files."
argument-hint: "Optional scope: branch name to diff against (defaults to origin/main), or a specific file path"
---

# Code Review Skill

## What This Skill Does
Performs a structured, PR-scope code review across all files changed in the current branch. It is the read-only pre-merge gate — it finds violations but never fixes them. Use the `self-code-review-fix` agent to auto-fix findings.

---

## Constraints
- DO NOT edit any file — read and report only
- DO NOT suggest performance improvements or style opinions outside the checklist
- DO NOT approve a file that has CRITICAL findings
- ALWAYS run `git fetch origin` before diffing to avoid stale remote refs

---

## Procedure

### Step 1 — Identify Changed Files
```bash
git fetch origin
git diff origin/main...HEAD --name-only
```

If the remote tracking branch doesn't exist yet:
```bash
git diff $(git merge-base HEAD origin/main)...HEAD --name-only
```

Filter to actionable source files only:
- **Include**: `**/*.tsx`, `**/*.ts`, `**/*.scss`, `**/*.module.scss`
- **Exclude**: `*.d.ts`, `*.json`, `*.md`, `node_modules/**`, `dist/**`

If no changed source files are found, report: `No source file changes detected in current branch` and stop.

### Step 2 — Classify Each File
Group the changed files by type:

| Type | Pattern | Checklist |
|---|---|---|
| React component | `src/components/**/*.tsx` | TypeScript + React + A11y |
| Custom hook | `src/hooks/**/*.ts` | TypeScript + Hook rules |
| Redux slice | `src/store/**/*Slice.ts` | TypeScript + Redux |
| RTK Query | `src/store/**/*ApiSlice.ts` | TypeScript + RTK Query |
| Test file | `**/*.test.{ts,tsx}` | Testing standards |
| SCSS module | `**/*.module.scss` | SCSS standards |
| Utility | `src/utils/**/*.ts` | TypeScript only |

### Step 3 — Review Each File
Read each changed file in full. Apply the checklist matching its type.

---

#### Checklist: TypeScript (all `.ts`/`.tsx` files)
- [ ] No `any` used anywhere — use `unknown`, generics, or type narrowing
- [ ] All function parameters have explicit types
- [ ] All functions have explicit return types
- [ ] Types co-located in `.types.ts` — not inlined in the implementation file
- [ ] No unguarded `!` non-null assertions without a comment justification
- [ ] Import order: react → external → @spglobal → aliases → relative parent → relative sibling → type imports → styles
- [ ] Path aliases used (`@components/`, `@store/`, `@hooks/`, `@utils/`) — no `../../../` chains
- [ ] No unused imports

#### Checklist: React Component (`.tsx`)
- [ ] Functional component — no class components
- [ ] `React.memo()` applied with `displayName` set
- [ ] Named export only — no `export default`
- [ ] `data-testid` on root element and all interactive children (kebab-case)
- [ ] No inline styles (`style={{ ... }}`)
- [ ] `useAppDispatch` / `useAppSelector` — not raw `useDispatch` / `useSelector`
- [ ] Floating promises handled: `await` or `void fn().catch(...)`

#### Checklist: Custom Hook (`.ts` in `src/hooks/`)
- [ ] Name starts with `use` — camelCase
- [ ] `Use[Name]Return` interface defined in `.types.ts` and used as return type
- [ ] All callbacks wrapped in `useCallback` with complete dependency arrays
- [ ] `useAppDispatch` / `useAppSelector` — not raw hooks
- [ ] `useEffect` cleanups present where timers, subscriptions, or event listeners are set up
- [ ] Barrel `index.ts` exports both the hook and its return type

#### Checklist: Redux Slice (`*Slice.ts`)
- [ ] `createSlice` used — not manual `createReducer`
- [ ] State type defined in `[feature]Slice.types.ts`
- [ ] All reducers typed with `PayloadAction<T>`
- [ ] Selectors exported as `selectX` named functions with return type annotations
- [ ] Slice registered in `store.ts`
- [ ] `reset` action returns `initialState` — not mutates

#### Checklist: RTK Query (`*ApiSlice.ts`)
- [ ] `apiSlice.injectEndpoints({ overrideExisting: false })`
- [ ] Typed generics on every endpoint: `build.query<Response, Request>` / `build.mutation<Res, Req>`
- [ ] `Method` enum used — no raw `'GET'` / `'POST'` strings
- [ ] `transformResponse` maps raw DTO (snake_case) to domain model (camelCase) — DTO never leaves this function
- [ ] `transformErrorResponse` uses the shared `toApiError` helper — never an inline `{ message: string }` shape
  ```typescript
  // ✅ CORRECT — returns full ApiError { message, code, status }
  transformErrorResponse: toApiError,

  // ❌ VIOLATION (MAJOR) — missing code/status, not the shared ApiError type
  transformErrorResponse: (error) => ({ message: (error.data as { message?: string })?.message ?? 'Unknown error' }),
  ```
- [ ] LIST sentinel tag on every list query
  ```typescript
  // ✅ CORRECT — sentinel allows create/delete to invalidate the whole list
  providesTags: (result) => result
    ? [{ type: 'User', id: 'LIST' }, ...result.items.map(({ userId }) => ({ type: 'User' as const, id: userId }))]
    : [{ type: 'User', id: 'LIST' }],

  // ❌ VIOLATION (MAJOR) — no LIST sentinel; a create mutation can never invalidate this list
  providesTags: (result) => result?.items.map(({ userId }) => ({ type: 'User', id: userId })) ?? [],
  ```
- [ ] `providesTags` on queries; `invalidatesTags` on mutations
- [ ] Mutations that create/delete invalidate both the item tag AND `{ id: 'LIST' }`
- [ ] Both `useXQuery` and `useLazyXQuery` exported per query endpoint
- [ ] New tag types registered in `apiSlice.ts` `tagTypes`
- [ ] DTO field names (snake_case) do not appear in domain model or component code
  ```typescript
  // ❌ VIOLATION (CRITICAL) — DTO leaks out of transformResponse
  transformResponse: (dto: GetUserProfileDto) => dto,  // avatar_url, user_id still on object
  // ✅ CORRECT
  transformResponse: (dto: GetUserProfileDto): UserProfile => mapDtoToUserProfile(dto),
  ```

#### Checklist: Tests (`*.test.{ts,tsx}`)
- [ ] Lives in `tests/` folder adjacent to source
- [ ] `renderWithProvider` used for component tests — not bare `render`
- [ ] `renderHook + act` used for hook tests
- [ ] `userEvent` used — `fireEvent` never used
- [ ] No `any` in mocks — typed with `ReturnType<typeof hook>` or explicit interface
- [ ] Tests cover: happy path, edge cases, loading state, error state
- [ ] No snapshot tests of large component trees

#### Checklist: SCSS Module (`*.module.scss`)
- [ ] All class names in kebab-case — no camelCase, no PascalCase
- [ ] No `!important`
- [ ] No hardcoded color/spacing values that should be tokens
- [ ] Conditional classes applied via `classnames` / `clsx` in the TSX file — not inline styles

#### Checklist: Accessibility (all `.tsx` files)
- [ ] No `<div onClick>` — use `<button>` for actions, `<a href>` for links
- [ ] Every form `<input>` has an associated `<label htmlFor>` or `aria-label`
- [ ] Images have meaningful `alt` text; decorative images have `alt=""`
- [ ] Interactive elements are keyboard-reachable (no `tabIndex={-1}` on operable elements)
- [ ] Error messages have `role="alert"`; dynamic updates have `aria-live`

---

### Step 4 — Produce Report
Output a structured findings report:

```
## Code Review — [branch name] vs origin/main
Date: [date]
Files reviewed: N

---

### src/components/UserCard/UserCard.tsx

#### CRITICAL
- [TypeScript] `any` used on line 31: `const mapped: any = response.data`
  Fix: define `UserCardData` interface in `UserCard.types.ts` and replace `any`

#### MAJOR
- [React] `displayName` not set after `React.memo()`:
    const UserCard = React.memo(function UserCard(...) { ... });
    // Missing: UserCard.displayName = 'UserCard';
  Fix: add `UserCard.displayName = 'UserCard'` after the wrapped declaration

- [React] Floating promise not handled on line 52:
    handleSave();  // ❌ returns Promise<void>, but not awaited or void-ed
  Fix: `void handleSave().catch(console.error);`

#### MINOR
- [Import] Style import appears before type imports on line 8; must be last

#### INFO
- [Accessibility] Decorative icon inside <button> missing `aria-hidden="true"` — minor screen reader verbosity

---

### src/store/user/userApiSlice.ts

#### CRITICAL
- [RTK Query] DTO leaks out of `transformResponse` on `listUsers` endpoint (line 44):
    transformResponse: (dto: GetUsersDto) => dto,  // ❌ snake_case fields escape the boundary
  Fix: add a `mapDtoToUser(dto)` mapper and call it inside `transformResponse`

#### MAJOR
- [RTK Query] `transformErrorResponse` on `updateUser` returns an ad-hoc shape, not `ApiError` (line 77):
    transformErrorResponse: (error) => ({ message: error.data?.message ?? 'Unknown' }),  // ❌ missing code + status
  Fix: replace with `transformErrorResponse: toApiError` using the shared helper

- [RTK Query] `listUsers` query is missing the LIST sentinel tag (line 50):
    providesTags: (result) => result?.items.map(u => ({ type: 'User', id: u.userId })) ?? []
    // ❌ a createUser mutation can never invalidate this list cache
  Fix: prepend `{ type: 'User', id: 'LIST' }` to the providesTags array

---

## Summary
| Severity | Count |
|---|---|
| CRITICAL | 2 |
| MAJOR    | 4 |
| MINOR    | 1 |
| INFO     | 1 |

**Verdict**: ❌ NOT READY TO MERGE — resolve CRITICAL findings before merging.
```

### Verdict Rules
- **CRITICAL findings present** → `❌ NOT READY TO MERGE`
- **MAJOR findings present, no CRITICAL** → `⚠ NEEDS WORK — fix MAJOR findings`
- **Only MINOR/INFO** → `✅ APPROVED WITH NOTES — address at discretion`
- **No findings** → `✅ APPROVED — no violations found`

---

## Severity Definitions

| Severity | Definition | Examples |
|---|---|---|
| **CRITICAL** | Breaks runtime or violates a hard project constraint | `any` in production code; DTO leaking past `transformResponse`; RTK Query mutation side-effects silently lost |
| **MAJOR** | Incorrect pattern that will cause bugs or fails a non-negotiable standard | `transformErrorResponse` returning wrong shape; missing LIST sentinel; floating promise unhandled; `fireEvent` in tests |
| **MINOR** | Minor deviation from standards; unlikely to cause bugs | Import order wrong; `data-testid` missing on a non-critical element |
| **INFO** | Style observation or improvement suggestion | Accessibility verbosity; naming inconsistency |
