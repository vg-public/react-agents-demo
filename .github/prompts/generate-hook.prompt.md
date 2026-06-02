---
description: "Create a typed custom React hook with explicit return types in a .types.ts file and a complete renderHook+act test suite. Hook uses useAppDispatch and useAppSelector for Redux integration and handles floating promises."
agent: agent
argument-hint: "Hook name and purpose (e.g., useUserProfile - fetch and cache the current user's profile data)"
---

Create a complete custom React hook for: **${input}**

Deliver 3 files:

---

**1. `src/hooks/use[Name]/use[Name].types.ts`**
- `Use[Name]Return` interface — all returned values and functions explicitly typed
- Any input parameter types the hook accepts
- No `any` anywhere

**2. `src/hooks/use[Name]/use[Name].ts`**
- Named `use[Name]` with the `use` prefix (camelCase)
- Explicit return type: `Use[Name]Return` (imported from `.types.ts`)
- Use `useAppDispatch` and `useAppSelector` for Redux (never raw hooks)
- Use RTK Query hooks if the hook needs server data
- Handle loading, error, and success states explicitly with typed state
- Handle floating promises — `await` or `void` all async operations
- Import order: react → RTK/store hooks → aliases → relative → types

**3. `src/hooks/use[Name]/tests/use[Name].test.ts`**
- `renderHook` + `act` from `@testing-library/react`
- Cover: initial state, each state transition, async loading state, error state, cleanup on unmount
- Typed `jest.mock()` for any RTK Query hooks — use `ReturnType<typeof hook>` for mock return type
- Target coverage: ≥ 90%
- No `any` in mocks

---

If the hook belongs to a specific feature (rather than being shared), place it adjacent to that feature at `src/components/[Feature]/use[Name]/` instead.
