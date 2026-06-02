---
description: "Redux Toolkit and RTK Query standards. Use when creating slices, configuring the store, writing API endpoints, or working in src/store/. Covers createSlice, configureStore, apiSlice.injectEndpoints, Method enum, transformResponse, providesTags, and typed hooks."
applyTo: "src/store/**"
---

# Redux Toolkit + RTK Query Standards

## Store Structure

```
src/store/
  store.ts                — configureStore, root reducer, RootState, AppDispatch
  apiSlice.ts             — single createApi base query
  hooks.ts                — useAppDispatch, useAppSelector typed exports
  [feature]/
    [feature]Slice.ts       — createSlice for local state
    [feature]Slice.types.ts — state shape, action payload types
    [feature]ApiSlice.ts    — injectEndpoints for feature API
    [feature]ApiSlice.types.ts — request/response interfaces
    tests/
      [feature]Slice.test.ts
      [feature]ApiSlice.test.ts
```

## `store.ts` — Required Registrations
Every new slice and the API middleware must be registered in `store.ts`.

> **Enforcement**: If a slice is not registered here, `useAppSelector` calls against that slice will return `undefined` at runtime. After adding any slice, verify the reducer map in `store.ts` includes the new key before committing.

```typescript
import { configureStore } from '@reduxjs/toolkit';
import { setupListeners } from '@reduxjs/toolkit/query';
import { apiSlice } from './apiSlice';
import { userSlice } from './user/userSlice';

export const store = configureStore({
  reducer: {
    [apiSlice.reducerPath]: apiSlice.reducer,
    user: userSlice.reducer,
    // register new slices here
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(apiSlice.middleware),
});

setupListeners(store.dispatch);

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
```

## Typed App Hooks — Always Use

```typescript
// src/store/hooks.ts
import { useDispatch, useSelector } from 'react-redux';
import type { RootState, AppDispatch } from './store';

export const useAppDispatch = (): AppDispatch => useDispatch<AppDispatch>();
export const useAppSelector = <T>(selector: (state: RootState) => T): T =>
  useSelector<RootState, T>(selector);
```

## `createSlice` Template

```typescript
import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { RootState } from '@store/store';
import type { UserState, SetUserPayload } from './userSlice.types';

const initialState: UserState = {
  currentUser: null,
  isLoading: false,
};

export const userSlice = createSlice({
  name: 'user',
  initialState,
  reducers: {
    setUser(state, action: PayloadAction<SetUserPayload>): void {
      state.currentUser = action.payload.user;
    },
    clearUser(state): void {
      state.currentUser = null;
    },
  },
});

export const { setUser, clearUser } = userSlice.actions;
export const selectCurrentUser = (state: RootState) => state.user.currentUser;
```

## `createEntityAdapter` — Normalized Entity Collections

Use `createEntityAdapter` for any slice managing a keyed collection of entities. Never hand-roll `byId`/`allIds` maps — the adapter provides them plus CRUD helper methods.

```typescript
import { createEntityAdapter, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { RootState } from '@store/store';
import type { User } from './userSlice.types';

// Adapter manages { ids: string[], entities: Record<string, User> }
const userAdapter = createEntityAdapter<User>({
  selectId: (user) => user.userId,                                              // key field
  sortComparer: (a, b) => a.displayName.localeCompare(b.displayName),          // optional sort
});

export const userSlice = createSlice({
  name: 'user',
  initialState: userAdapter.getInitialState(),    // → { ids: [], entities: {} }
  reducers: {
    addUsers(state, action: PayloadAction<User[]>): void {
      userAdapter.addMany(state, action.payload);
    },
    upsertUser(state, action: PayloadAction<User>): void {
      userAdapter.upsertOne(state, action.payload);   // add-or-replace
    },
    removeUser(state, action: PayloadAction<string>): void {
      userAdapter.removeOne(state, action.payload);
    },
    resetUser(): ReturnType<typeof userAdapter.getInitialState> {
      return userAdapter.getInitialState();
    },
  },
});

// getSelectors() generates: selectAll, selectById, selectIds, selectEntities, selectTotal
const { selectAll: selectAllUsers, selectById: selectUserById } =
  userAdapter.getSelectors<RootState>((state) => state.user);

export { selectAllUsers, selectUserById };
```

**Rule**: Use `createEntityAdapter` whenever a slice stores items that have a stable unique identifier. Use a plain array only when items have no stable unique identifier. If items have a unique ID, always use `createEntityAdapter` even if display order matters — use `sortComparer` to maintain order.

## `createSelector` — Memoized Derived State

Never compute derived values in a plain selector function — they re-run on every `useSelector` call. Use `createSelector` (re-exported from `@reduxjs/toolkit`):

```typescript
import { createSelector } from '@reduxjs/toolkit';
import type { RootState } from '@store/store';

const selectAllUsers   = (state: RootState): User[]  => selectAllUsersFromAdapter(state);
const selectSearchQuery = (state: RootState): string => state.user.searchQuery;

// BAD — .filter() re-runs on every render regardless of whether users changed
export const selectActiveUsersBad = (state: RootState): User[] =>
  state.user.users.filter((u) => u.isActive);

// GOOD — only recomputes when selectAllUsers output changes reference
export const selectActiveUsers = createSelector(
  [selectAllUsers],
  (users): User[] => users.filter((u) => u.isActive)
);

// GOOD — multiple inputs; only recomputes when either input changes
export const selectFilteredUsers = createSelector(
  [selectAllUsers, selectSearchQuery],
  (users, query): User[] =>
    users.filter((u) => u.displayName.toLowerCase().includes(query.toLowerCase()))
);
```

**Rules:**
- Any `.filter()`, `.map()`, `.sort()`, or `.reduce()` on state data **must** use `createSelector`
- Input selectors should be simple raw-state reads — keep them cheap
- Name all selectors with the `selectX` prefix matching the output shape

## `createAsyncThunk` — Non-HTTP Side Effects Only

**RTK Query handles all HTTP.** `createAsyncThunk` is only for non-HTTP async side effects: localStorage, IndexedDB, Web Crypto, device APIs, Web Workers.

```typescript
import { createAsyncThunk } from '@reduxjs/toolkit';
import type { ApiError } from '@store/api.types';
import type { UserPreferences } from './userSlice.types';

// Typed signature: createAsyncThunk<ReturnType, ArgType, { rejectValue: ErrorType }>
export const loadUserPreferences = createAsyncThunk<
  UserPreferences,           // type of action.payload on fulfilled
  string,                    // argument type passed to the thunk
  { rejectValue: ApiError }  // typed rejection value
>(
  'user/loadPreferences',
  async (userId, thunkAPI) => {
    try {
      const stored = localStorage.getItem(`prefs:${userId}`);
      return stored
        ? (JSON.parse(stored) as UserPreferences)
        : { theme: 'light', language: 'en', notificationsEnabled: true };
    } catch {
      // rejectWithValue produces a typed rejected action payload
      return thunkAPI.rejectWithValue({
        message: 'Could not load preferences',
        code: 'PREFS_LOAD_FAILED',
        status: 0,
      });
    }
  }
);

// Wire into the slice via extraReducers — maps lifecycle to discriminated union state
export const userSlice = createSlice({
  name: 'user',
  initialState,
  reducers: { /* ... */ },
  extraReducers: (builder) => {
    builder
      .addCase(loadUserPreferences.pending, (state): void => {
        state.preferencesState = { status: 'loading' };
      })
      .addCase(loadUserPreferences.fulfilled, (state, action): void => {
        state.preferencesState = { status: 'success', data: action.payload };
      })
      .addCase(loadUserPreferences.rejected, (state, action): void => {
        state.preferencesState = {
          status: 'error',
          error: action.payload ?? { message: 'Unknown', code: 'UNKNOWN', status: 0 },
        };
      });
  },
});
```

**When NOT to use `createAsyncThunk` for HTTP:**

```typescript
// BAD — reinvents what RTK Query provides (caching, tags, loading state, deduplication)
export const fetchUser = createAsyncThunk('user/fetch', async (userId: string) => {
  const res = await fetch(`/api/users/${userId}`);
  return res.json();
});

// GOOD — RTK Query endpoint handles all of the above automatically
getUser: build.query<GetUserResponse, GetUserRequest>({ /* ... */ }),
```

## Reducer Conventions

**Naming** — always present-tense verb prefix: `setX`, `addX`, `removeX`, `clearX`, `updateX`, `toggleX`, `resetX`

```typescript
// GOOD
reducers: { setCurrentUser, clearCurrentUser, addNotification, removeNotification, toggleSidebar }

// BAD — past tense, noun-only, or ambiguous
reducers: { userSet, clear, notification, handle }
```

**`reset[Feature]` is required on every slice** — always include a reset action for navigation / unmount cleanup:

```typescript
resetUser(): UserState {
  return initialState;  // return new object — Immer replaces state entirely
},
```

**Immer mutation rules** — inside reducers, either mutate directly **or** return a new value. Never both:

```typescript
// GOOD — direct mutation (Immer tracks the draft and produces an immutable update)
setUser(state, action: PayloadAction<User>): void {
  state.currentUser = action.payload;
},

// GOOD — return new value (required when replacing top-level state)
resetUser(): UserState {
  return initialState;
},

// BAD — mutates AND returns → Immer throws at runtime
setUser(state, action): UserState {
  state.currentUser = action.payload;
  return state;           // ← never do this
},

// BAD — mutating store state outside a reducer breaks time-travel debugging
store.getState().user.currentUser = newUser;  // ← never do this
```

## Slice Rules Checklist
- [ ] `createEntityAdapter` used for any collection slice (no hand-rolled `byId`/`allIds`)
- [ ] All derived state uses `createSelector` — no raw `.filter()`/`.map()` in selectors
- [ ] `createAsyncThunk` only for non-HTTP side effects; RTK Query used for all HTTP
- [ ] `extraReducers` maps thunk lifecycle to discriminated union state (`pending`/`fulfilled`/`rejected`)
- [ ] `reset[Feature]` action present on every slice
- [ ] All reducers use present-tense verb naming (`setX`, `clearX`, `addX`, `removeX`)
- [ ] Immer: reducers either mutate state OR return new value — never both

## Base API Slice — `apiSlice.ts`

```typescript
import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';

export const apiSlice = createApi({
  reducerPath: 'api',
  baseQuery: fetchBaseQuery({ baseUrl: '/api/v1' }),
  tagTypes: ['User', 'Product'], // register all tag types here
  endpoints: () => ({}),
});
```

## `injectEndpoints` — All Endpoints Must Follow This Pattern

```typescript
import { Method } from '@root/constants/method';
import { apiSlice } from '@store/apiSlice';
import type { GetUserRequest, GetUserResponse, UpdateUserRequest, UpdateUserResponse } from './userApiSlice.types';

export const userApiSlice = apiSlice.injectEndpoints({
  // overrideExisting: false in ALL production endpoint files.
  // Only test setup files may set overrideExisting: true to replace endpoints with mocks.
  overrideExisting: false,
  endpoints: (build) => ({
    getUser: build.query<GetUserResponse, GetUserRequest>({
      query: ({ userId }) => ({
        url: `/users/${userId}`,
        method: Method.GET,
      }),
      // transformResponse MUST map DTO → domain model; never use an identity pass-through.
      // The DTO (raw API shape) must never reach components — map it here.
      transformResponse: (dto: GetUserDto): GetUserResponse => ({
        data: {
          userId: dto.user_id,
          displayName: dto.display_name,
        },
        message: 'OK',
      }),
      // transformErrorResponse MUST return ApiError from src/store/api.types.ts.
      // Never return a one-off { message: string } shape.
      transformErrorResponse: (error): ApiError => ({
        message: (error.data as { message?: string })?.message ?? 'Unknown error',
        code: (error.data as { code?: string })?.code ?? 'UNKNOWN',
        status: error.status as number,
      }),
      providesTags: (result, error, { userId }) => [{ type: 'User', id: userId }],
    }),
    updateUser: build.mutation<UpdateUserResponse, UpdateUserRequest>({
      query: ({ userId, ...body }) => ({
        url: `/users/${userId}`,
        method: Method.PATCH,
        body,
      }),
      transformResponse: (dto: GetUserDto): UpdateUserResponse => ({
        data: {
          userId: dto.user_id,
          displayName: dto.display_name,
        },
        message: 'Updated',
      }),
      transformErrorResponse: (error): ApiError => ({
        message: (error.data as { message?: string })?.message ?? 'Unknown error',
        code: (error.data as { code?: string })?.code ?? 'UNKNOWN',
        status: error.status as number,
      }),
      invalidatesTags: (result, error, { userId }) => [{ type: 'User', id: userId }],
    }),
  }),
});

// Export both hooks for every query endpoint:
//   useXQuery     — use for data fetched automatically on component mount
//   useLazyXQuery — use for user-triggered fetches (e.g. search-on-click, load-on-demand)
export const {
  useGetUserQuery,
  useLazyGetUserQuery,
  useUpdateUserMutation,
} = userApiSlice;
```

## `Method` Enum

```typescript
// src/constants/method.ts
export const enum Method {
  GET = 'GET',
  POST = 'POST',
  PUT = 'PUT',
  PATCH = 'PATCH',
  DELETE = 'DELETE',
}
```

## Shared API Types — `src/store/api.types.ts`

Define these shared wrapper types once and reuse across all feature API slices:

```typescript
// src/store/api.types.ts

/** Standard envelope returned by the backend for single-resource responses */
export interface ApiResponse<T> {
  data: T;
  message: string;
}

/** Standard envelope for paginated list responses */
export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

/** Normalised error shape — produced by every transformErrorResponse */
export interface ApiError {
  message: string;
  code: string;
  status: number;
}
```

- Import these in every `[feature]ApiSlice.types.ts` instead of re-defining shapes
- `transformErrorResponse` must always return `ApiError` — never a one-off `{ message: string }`

## DTO → Domain Model Separation

The backend and the UI use different shapes. `transformResponse` is the **only** place where the raw API DTO is allowed — components must never see snake_case or undocumented backend fields.

```typescript
// BAD — raw DTO leaks into the component tree
interface GetUserResponse { user_id: string; display_name: string; }

// GOOD — DTO stays at the API boundary
interface GetUserDto { user_id: string; display_name: string; }    // raw API shape
interface User { userId: string; displayName: string; }            // domain model

// transformResponse maps DTO → domain model
transformResponse: (dto: GetUserDto): User => ({
  userId: dto.user_id,
  displayName: dto.display_name,
}),
```

**Naming convention:**
- DTOs (raw API shapes): suffix `Dto` — `GetUserDto`, `CreateOrderDto`
- Domain models (used by components): no suffix — `User`, `Order`
- Request interfaces: suffix `Request` — `GetUserRequest`
- Response interfaces: suffix `Response` — wraps domain model, e.g. `ApiResponse<User>`

## List Endpoint Tag Convention

List queries must **always** include a `LIST` sentinel tag alongside individual item tags so that `POST`/`DELETE` mutations can invalidate the whole list:

```typescript
// Query — provides LIST sentinel + individual item tags
providesTags: (result) =>
  result
    ? [
        { type: 'User', id: 'LIST' },
        ...result.items.map(({ userId }) => ({ type: 'User' as const, id: userId })),
      ]
    : [{ type: 'User', id: 'LIST' }],

// Create mutation — invalidates the list
invalidatesTags: [{ type: 'User', id: 'LIST' }],

// Delete mutation — invalidates list + the specific item
invalidatesTags: (result, error, id) => [
  { type: 'User', id: 'LIST' },
  { type: 'User', id },
],
```

## Optimistic Updates — When to Use `onQueryStarted`

Use `onQueryStarted` only for mutations where perceived latency is critical (e.g. toggle, reorder). For all other mutations, rely on `invalidatesTags` re-fetch instead.

```typescript
updateUserOptimistic: build.mutation<UpdateUserResponse, UpdateUserRequest>({
  query: ({ userId, ...body }) => ({ url: `/users/${userId}`, method: Method.PATCH, body }),
  transformResponse: (dto: GetUserDto): UpdateUserResponse => ({ /* DTO → domain */ } as UpdateUserResponse),
  transformErrorResponse: (error): ApiError => ({
    message: (error.data as { message?: string })?.message ?? 'Unknown error',
    code: (error.data as { code?: string })?.code ?? 'UNKNOWN',
    status: error.status as number,
  }),
  invalidatesTags: (result, error, { userId }) => [{ type: 'User', id: userId }],
  async onQueryStarted({ userId, ...patch }, { dispatch, queryFulfilled }) {
    // Apply the optimistic update to the cache immediately
    const patchResult = dispatch(
      userApiSlice.util.updateQueryData('getUser', { userId }, (draft) => {
        Object.assign(draft, patch);
      })
    );
    try {
      await queryFulfilled;
    } catch {
      // Always undo the optimistic update on failure
      patchResult.undo();
    }
  },
}),
```

**Rules:**
- Only use `onQueryStarted` when optimistic UI is explicitly required
- Always call `patchResult.undo()` in the `catch` block — never swallow the failure
- For all other mutations rely on `invalidatesTags` to trigger a re-fetch

## Rules Checklist for Every Endpoint
- [ ] `overrideExisting: false` (test setup files only: `overrideExisting: true` permitted)
- [ ] Typed generics: `build.query<Response, Request>` or `build.mutation<Res, Req>`
- [ ] `Method` enum used for HTTP verb — never a raw string
- [ ] `transformResponse` maps DTO → domain model (never an identity pass-through)
- [ ] `transformErrorResponse` returns `ApiError` from `src/store/api.types.ts` (never `{ message: string }`)
- [ ] `providesTags` (queries) — list endpoints include `{ id: 'LIST' }` sentinel
- [ ] `invalidatesTags` (mutations) — invalidates `LIST` sentinel where appropriate
- [ ] Both `useXQuery` (mount-fetch) and `useLazyXQuery` (user-triggered fetch) exported for every query endpoint
- [ ] New slice registered in `store.ts` (missing registration → `useAppSelector` returns `undefined`)
- [ ] New tag types registered in `apiSlice.ts` `tagTypes` array
