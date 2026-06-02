# Copilot Instructions — React Agents Demo

## Tech Stack
- **Framework**: React 19 + Vite (Oxc-powered JSX)
- **Language**: TypeScript only — ALL files must be `.ts` or `.tsx`; never `.js`/`.jsx`
- **Styling**: CSS Modules + SCSS (`.module.scss`); `classnames` for conditional classes
- **State**: Redux Toolkit (`createSlice`, `configureStore`)
- **API**: RTK Query via `apiSlice.injectEndpoints()`
- **Testing**: Jest + `@testing-library/react`
- **Linting**: ESLint flat config (Airbnb style guide)

---

## TypeScript Rules — NON-NEGOTIABLE
- **NEVER use `any`** — use `unknown`, proper generics, or type narrowing instead
- All function parameters and return types must be **explicit**
- Co-locate component/hook types in a sibling `[Name].types.ts` file
- `tsconfig.json` must have `"strict": true`
- Use configured path aliases: `@root/`, `@components/`, `@store/`, `@hooks/`, `@utils/`

---

## Import Order (strictly enforced by ESLint)
1. `react` and `react-dom`
2. External npm packages
3. `@spglobal/*` scoped packages
4. Internal aliases (`@components/`, `@store/`, `@hooks/`, `@utils/`, `@root/`)
5. Relative parent imports (`../`)
6. Relative sibling imports (`./`)
7. Type-only imports (`import type ...`)
8. Style imports (`.module.scss`)

---

## Component Delivery Checklist
Every React component **must** be delivered as a 4-file bundle:
- `[Name].tsx` — functional component, `React.memo()`, `data-testid` attributes
- `[Name].types.ts` — `[Name]Props` interface + component-local types
- `[Name].module.scss` — scoped SCSS styles, kebab-case class names
- `tests/[Name].test.tsx` — RTL tests via `renderWithProvider`

---

## Styling Rules
- CSS Modules + SCSS: `import styles from './[Name].module.scss'`
- Class names must be **kebab-case**: `.user-card`, `.action-button--disabled`
- Use `classnames` (or `clsx`) for conditional class application
- **No inline styles** — never `style={{ ... }}`
- **No `!important`** — fix specificity properly
- Generate `.scss.d.ts` type declarations for SCSS modules

---

## Redux Toolkit Rules
- All global state uses `createSlice` + `configureStore`
- Use `useAppDispatch` and `useAppSelector` typed hooks — never raw `useDispatch`/`useSelector`
- Single base API in `src/store/apiSlice.ts` using `createApi`
- New endpoints always use `apiSlice.injectEndpoints({ overrideExisting: false })`
- Every new slice must be registered in `store.ts` with `apiSlice.middleware` + `setupListeners`

---

## RTK Query Rules
- Typed generics on every endpoint: `build.query<ResponseType, RequestType>`
- Use the project `Method` enum for all HTTP verbs — never raw strings
- Always include `transformResponse` and `transformErrorResponse`
- Always include `providesTags` (queries) and `invalidatesTags` (mutations)
- Export both `useXQuery` and `useLazyXQuery` hooks per query endpoint

---

## Testing Rules
- Tests live in a `tests/` folder **adjacent** to the source file
- Filenames: `[Name].test.tsx` (components) or `[Name].test.ts` (utils/hooks)
- Use `renderWithProvider` test wrapper for all component tests
- Use `renderHook + act` for custom hook tests
- Use typed `jest.mock()` for RTK Query hooks and external modules
- Coverage targets: **≥ 80%** overall; **≥ 90%** for critical paths (store, API layer, hooks)
- Use `@testing-library/user-event` — never `fireEvent`

---

## Accessibility
- Follow WCAG 2.1 AA
- All interactive elements must have accessible labels
- Use semantic HTML over generic `div`/`span` for interactive roles
- `data-testid` values must be kebab-case: `data-testid="user-card-submit-btn"`

---

## Floating Promises
- Always `await` or `.catch()` async operations — never leave returned promises unhandled
- Mark fire-and-forget with `void`: `void fetchData().catch(console.error)`
- Async event handlers: `const handleClick = async (): Promise<void> => {}`
