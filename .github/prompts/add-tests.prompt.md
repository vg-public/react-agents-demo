---
description: "Generate Jest + React Testing Library tests for a React component, custom hook, Redux slice, or RTK Query endpoint. Uses renderWithProvider for components, renderHook+act for hooks, typed jest.mock() for RTK Query. Targets 80% coverage (90%+ for critical paths)."
agent: agent
argument-hint: "File path or description of the code to test (e.g., src/components/UserCard/UserCard.tsx)"
---

Write a complete Jest + RTL test suite for: **${input}**

---

**Test File Location**: `tests/[Name].test.tsx` (or `.test.ts` for non-JSX) — adjacent to the source file.

**For React Components**:
- Import `renderWithProvider` from `@utils/test-utils` — required for all component tests
- Cover: renders without error, displays content from props, handles user interactions, loading state, error state (if applicable)
- Use `userEvent` for all interactions — never `fireEvent`
- Query priority: `getByRole` → `getByLabelText` → `getByText` → `getByTestId`
- Type all `jest.fn()` callback props

**For Custom Hooks**:
- Use `renderHook` + `act` from `@testing-library/react`
- Cover: initial state, each state transition, async operations, cleanup on unmount

**For Redux Slices**:
- Test reducers as pure functions — no store needed
- Test each exported selector against a mock `RootState`
- Cover: initial state, each action, edge cases (null inputs, empty arrays)

**For RTK Query Endpoints**:
- Use typed `jest.mock()` — mock return value as `ReturnType<typeof useXQuery>`
- Cover: loading state, success state with mock data, error state

**Coverage target**: ≥ 80% lines and branches; ≥ 90% for store slices, hooks, and API layer.

**Rules**:
- No `any` in mock types — use `ReturnType<typeof hook>` or explicit interfaces
- No `fireEvent` — `userEvent` only
- No full-tree snapshots — targeted assertions only
- AAA pattern for every test case
