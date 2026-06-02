---
name: custom-hook
description: "Scaffold a custom React hook from scratch. Creates the complete 4-file bundle: hook implementation (.ts), co-located types (.types.ts), barrel index.ts, and tests (tests/use[Name].test.ts). Enforces Use[Name]Return interface, useAppDispatch/useAppSelector, explicit return type, renderHook+act tests, and ≥90% coverage target."
argument-hint: "Hook name and purpose (e.g., 'useUserPreferences — reads and persists user preferences from Redux + localStorage')"
---

# Custom Hook Scaffold

## What This Skill Delivers
A complete, standards-compliant custom hook bundle:
- `use[Name].ts` — hook implementation with explicit `Use[Name]Return` return type
- `use[Name].types.ts` — `Use[Name]Return` interface and all local types
- `index.ts` — barrel export for the feature's public API
- `tests/use[Name].test.ts` — RTL `renderHook + act` test suite targeting ≥90% coverage

---

## Constraints
- NEVER use `any` — type all state, params, and return values explicitly
- ALWAYS define a `Use[Name]Return` interface in the `.types.ts` file and use it as the hook's return type
- NEVER call hooks conditionally
- ALWAYS use `useAppDispatch` / `useAppSelector` — never raw `useDispatch` / `useSelector`
- ALWAYS handle floating promises: `await` or `void fn().catch(console.error)`
- NEVER export the hook as a default export — named export only
- ALWAYS place tests in a `tests/` folder adjacent to the source file
- ALWAYS derive a single discriminated-union view state from RTK Query flags — never expose multiple booleans to callers

---

## Procedure

### Step 1 — Gather Context
1. Check whether the hook already exists at the target path. If it does, stop and ask whether to overwrite or abort.
2. If the hook needs Redux state: read `src/store/store.ts` to understand available slices and selectors.
3. If the hook needs API data: read the relevant `[feature]ApiSlice.ts` to identify available RTK Query hooks.
4. Search `src/hooks/` for a similarly scoped hook to use as a secondary reference.

### Step 2 — Create Types File
Create `src/hooks/use[Name]/use[Name].types.ts`:

```typescript
// use[Name].types.ts
// — Required props first, optional last
// — Callbacks typed with explicit param + return types
// — If the hook accepts options, declare Use[Name]Options separately

import type { ApiError } from '@store/api.types';

/** Input options for the hook (omit if the hook takes no arguments) */
export interface UseUserProfileOptions {
  userId: string;
}

/** Discriminated union — caller gets one shape, not a bag of booleans */
type UserProfileViewState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'success'; displayName: string; avatarUrl: string | null }
  | { status: 'error'; error: ApiError };

/** Public contract returned by the hook */
export interface UseUserProfileReturn {
  viewState: UserProfileViewState;
  save: (displayName: string) => Promise<void>;
  isSaving: boolean;
}
```

Rules:
- All properties must have explicit types — no `any`
- Prefer a single `viewState` discriminated union over parallel `isLoading`/`isError`/`data` booleans — matches the canonical `UserProfile.tsx` pattern
- Callbacks must declare typed params and return types (`() => void`, `(id: string) => Promise<void>`)
- Group: state/derived values first → actions/callbacks → status flags last

### Step 3 — Create Hook Implementation
Create `src/hooks/use[Name]/use[Name].ts`:

```typescript
// useUserProfile.ts
import { useMemo, useCallback } from 'react';
import { useAppDispatch } from '@store/hooks';
import {
  useGetUserProfileQuery,
  useUpdateUserProfileMutation,
} from '@store/userProfile/userProfileApiSlice';
import type { ApiError } from '@store/api.types';
import type { UseUserProfileOptions, UseUserProfileReturn } from './useUserProfile.types';

// Discriminated union — mirrors the pattern in UserProfile.tsx reference example
type ViewState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'success'; displayName: string; avatarUrl: string | null }
  | { status: 'error'; error: ApiError };

export function useUserProfile({ userId }: UseUserProfileOptions): UseUserProfileReturn {
  const { data, isLoading, isError, error } = useGetUserProfileQuery({ userId });
  const [updateProfile, { isLoading: isSaving }] = useUpdateUserProfileMutation();

  // Derive a single discriminated union — never expose raw RTK Query flags
  const viewState = useMemo((): ViewState => {
    if (isLoading) return { status: 'loading' };
    if (isError)   return { status: 'error', error: error as ApiError };
    if (data)      return { status: 'success', displayName: data.data.displayName, avatarUrl: data.data.avatarUrl };
    return { status: 'idle' };
  }, [isLoading, isError, error, data]);

  // Async callback — always typed as Promise<void>
  // void the call at the usage site to acknowledge the floating promise
  const save = useCallback(async (displayName: string): Promise<void> => {
    await updateProfile({ userId, displayName }).unwrap();
  }, [updateProfile, userId]);

  return { viewState, save, isSaving };
}
```

Rules:
- Hook name: `use` prefix + PascalCase body — `useUserProfile`, not `use_user_profile`
- Return type annotation is mandatory: `): UseUserProfileReturn {`
- Derive discriminated union from RTK Query flags via `useMemo` — do not return raw `isLoading`/`isError`/`data` triple
- Wrap all callbacks in `useCallback` with correct dependency arrays
- Type all `useState` calls explicitly: `useState<string>('')`, `useState<number | null>(null)`
- Type all `useRef` calls explicitly: `useRef<ReturnType<typeof setTimeout> | null>(null)`
- Async event handlers inside hook: `async (): Promise<void> =>`
- Floating promise at call site: `void save(name).catch(console.error)`

### Step 4 — Create Barrel Export
Create `src/hooks/use[Name]/index.ts`:

```typescript
export { useUserProfile } from './useUserProfile';
export type { UseUserProfileReturn, UseUserProfileOptions } from './useUserProfile.types';
```

### Step 5 — Create Tests
Create `src/hooks/use[Name]/tests/use[Name].test.ts`:

```typescript
import { renderHook, act, waitFor } from '@testing-library/react';
import { useUserProfile } from '../useUserProfile';
import { createWrapper } from '@utils/test-utils';

// Typed mock — matches RTK Query hook shape, no any
jest.mock('@store/userProfile/userProfileApiSlice', () => ({
  useGetUserProfileQuery: jest.fn(),
  useUpdateUserProfileMutation: jest.fn(),
}));

import {
  useGetUserProfileQuery,
  useUpdateUserProfileMutation,
} from '@store/userProfile/userProfileApiSlice';

const mockUseGetUserProfileQuery = useGetUserProfileQuery as jest.MockedFunction<typeof useGetUserProfileQuery>;
const mockUseUpdateUserProfileMutation = useUpdateUserProfileMutation as jest.MockedFunction<typeof useUpdateUserProfileMutation>;

const mockUpdateFn = jest.fn();

beforeEach(() => {
  mockUseUpdateUserProfileMutation.mockReturnValue([mockUpdateFn, { isLoading: false }] as ReturnType<typeof useUpdateUserProfileMutation>);
});

afterEach(() => jest.clearAllMocks());

describe('useUserProfile', () => {
  describe('viewState: loading', () => {
    it('returns status=loading while query is in flight', () => {
      mockUseGetUserProfileQuery.mockReturnValue({ isLoading: true, isError: false, data: undefined } as ReturnType<typeof useGetUserProfileQuery>);
      const { result } = renderHook(() => useUserProfile({ userId: 'u1' }), { wrapper: createWrapper() });
      expect(result.current.viewState.status).toBe('loading');
    });
  });

  describe('viewState: success', () => {
    it('returns status=success with user data when query resolves', () => {
      mockUseGetUserProfileQuery.mockReturnValue({
        isLoading: false,
        isError: false,
        data: { data: { displayName: 'Alice', avatarUrl: null } },
      } as ReturnType<typeof useGetUserProfileQuery>);
      const { result } = renderHook(() => useUserProfile({ userId: 'u1' }), { wrapper: createWrapper() });
      expect(result.current.viewState.status).toBe('success');
      if (result.current.viewState.status === 'success') {
        expect(result.current.viewState.displayName).toBe('Alice');
      }
    });
  });

  describe('viewState: error', () => {
    it('returns status=error with ApiError shape when query fails', () => {
      const apiError = { message: 'Not found', code: 'NOT_FOUND', status: 404 };
      mockUseGetUserProfileQuery.mockReturnValue({
        isLoading: false,
        isError: true,
        error: apiError,
        data: undefined,
      } as ReturnType<typeof useGetUserProfileQuery>);
      const { result } = renderHook(() => useUserProfile({ userId: 'u1' }), { wrapper: createWrapper() });
      expect(result.current.viewState.status).toBe('error');
      if (result.current.viewState.status === 'error') {
        expect(result.current.viewState.error.status).toBe(404);
      }
    });
  });

  describe('save callback', () => {
    it('calls updateProfile mutation with correct args', async () => {
      mockUseGetUserProfileQuery.mockReturnValue({ isLoading: false, isError: false, data: undefined } as ReturnType<typeof useGetUserProfileQuery>);
      mockUpdateFn.mockReturnValue({ unwrap: () => Promise.resolve() });
      const { result } = renderHook(() => useUserProfile({ userId: 'u1' }), { wrapper: createWrapper() });
      await act(async () => { await result.current.save('Bob'); });
      expect(mockUpdateFn).toHaveBeenCalledWith({ userId: 'u1', displayName: 'Bob' });
    });

    it('save reference is stable across re-renders', () => {
      mockUseGetUserProfileQuery.mockReturnValue({ isLoading: false, isError: false, data: undefined } as ReturnType<typeof useGetUserProfileQuery>);
      const { result, rerender } = renderHook(() => useUserProfile({ userId: 'u1' }), { wrapper: createWrapper() });
      const ref1 = result.current.save;
      rerender();
      expect(result.current.save).toBe(ref1); // useCallback ensures stability
    });
  });
});
```

Coverage targets:
- **≥ 90%** lines and branches — hooks are critical paths
- Test every discriminated union status: `idle`, `loading`, `success`, `error`
- Test every action/callback for its effect
- Test callback reference stability across re-renders
- Test `isSaving` state when mutation is in flight

### Step 6 — Verify
Confirm all created files satisfy:
- [ ] `Use[Name]Return` interface defined in `.types.ts`
- [ ] Hook return type explicitly annotated: `): Use[Name]Return`
- [ ] Discriminated union used instead of parallel boolean flags
- [ ] No `any` anywhere — mocks typed with `jest.MockedFunction<typeof hook>`
- [ ] No raw `useDispatch` / `useSelector`
- [ ] All callbacks wrapped in `useCallback` with complete dep arrays
- [ ] `useEffect` cleanup present wherever timers, subs, or event listeners are registered
- [ ] Barrel `index.ts` exports hook + type
- [ ] Tests cover ≥ 90% lines and branches
- [ ] All floating promises handled

---

## Common Patterns Reference

### Pattern A — Pure Redux state hook
```typescript
// useSelectedUser.types.ts
import type { UserProfile } from '@store/userProfile/userProfileApiSlice.types';
export interface UseSelectedUserReturn {
  selectedUser: UserProfile | null;
  selectUser: (userId: string) => void;
  clearSelection: () => void;
}

// useSelectedUser.ts
import { useCallback } from 'react';
import { useAppDispatch, useAppSelector } from '@store/hooks';
import { setSelectedUser, clearSelectedUser, selectSelectedUser } from '@store/userProfile/userProfileSlice';
import type { UseSelectedUserReturn } from './useSelectedUser.types';

export function useSelectedUser(): UseSelectedUserReturn {
  const dispatch = useAppDispatch();
  const selectedUser = useAppSelector(selectSelectedUser);

  const selectUser = useCallback((userId: string): void => {
    dispatch(setSelectedUser({ userId }));
  }, [dispatch]);

  const clearSelection = useCallback((): void => {
    dispatch(clearSelectedUser());
  }, [dispatch]);

  return { selectedUser, selectUser, clearSelection };
}
```

### Pattern B — Non-HTTP side effect via localStorage (mirrors createAsyncThunk pattern)
```typescript
// usePersistedFilter.ts
import { useState, useCallback, useEffect } from 'react';
import type { UsePersistedFilterReturn } from './usePersistedFilter.types';

const STORAGE_KEY = 'user-list-filter';

export function usePersistedFilter(): UsePersistedFilterReturn {
  const [query, setQueryState] = useState<string>(() => {
    // Lazy initialiser — reads from localStorage once on mount
    return localStorage.getItem(STORAGE_KEY) ?? '';
  });

  const setQuery = useCallback((value: string): void => {
    setQueryState(value);
    localStorage.setItem(STORAGE_KEY, value);
  }, []);

  const clearQuery = useCallback((): void => {
    setQueryState('');
    localStorage.removeItem(STORAGE_KEY);
  }, []);

  return { query, setQuery, clearQuery };
}
```

### Pattern C — Interval/timer with cleanup
```typescript
// usePolling.ts
import { useEffect, useRef, useCallback } from 'react';
import type { UsePollingOptions, UsePollingReturn } from './usePolling.types';

export function usePolling({ intervalMs, onTick }: UsePollingOptions): UsePollingReturn {
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const start = useCallback((): void => {
    if (timerRef.current !== null) return; // already running
    timerRef.current = setInterval((): void => { onTick(); }, intervalMs);
  }, [intervalMs, onTick]);

  const stop = useCallback((): void => {
    if (timerRef.current !== null) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  // Always clean up on unmount — never leak timers
  useEffect((): (() => void) => stop, [stop]);

  return { start, stop };
}
```
