---
name: rtk-query-endpoint
description: "Add one or more new RTK Query endpoints to an existing feature API slice. Use for day-2 work when a feature's slice already exists and you need to add a GET, POST, PATCH, or DELETE endpoint. Reads the existing slice to match patterns, adds typed DTO→domain mapper, uses toApiError helper, updates tag types in apiSlice.ts, exports hooks, and adds tests."
argument-hint: "Feature name and endpoint(s) to add (e.g., 'users feature: GET /users/:id/avatar, POST /users/:id/avatar')"
---

# RTK Query Endpoint — Add to Existing Slice

## What This Skill Does
Extends an **existing** `[feature]ApiSlice.ts` with one or more new endpoints. This is the day-2 workflow — the feature slice already exists, you need to grow its API surface.

Does NOT create a new `createApi` instance. Always uses `apiSlice.injectEndpoints()`.

---

## Constraints
- NEVER create a new `createApi` call — always extend via `injectEndpoints`
- NEVER set `overrideExisting: true`
- NEVER use raw HTTP verb strings — always use the project `Method` enum
- NEVER use `any` in request/response types — DTOs allowed only inside `transformResponse`
- ALWAYS map raw server DTOs (snake_case) to domain models (camelCase) inside `transformResponse` — DTOs must never reach components
- ALWAYS use the shared `toApiError` helper for `transformErrorResponse` — never inline `{ message: string }` shapes
- ALWAYS define `providesTags` on queries and `invalidatesTags` on mutations
- ALWAYS include the `{ id: 'LIST' }` sentinel tag on list queries — enables correct cache invalidation by create/delete mutations
- ALWAYS export both `useXQuery` AND `useLazyXQuery` for every query endpoint
- ALWAYS add new tag types to `src/store/apiSlice.ts` `tagTypes` array if not already present

---

## Procedure

### Step 1 — Read the Existing Slice
1. Read `src/store/[feature]/[feature]ApiSlice.ts` in full — understand the existing DTO mapper, `toApiError` helper, tag names, and hook export style.
2. Read `src/store/[feature]/[feature]ApiSlice.types.ts` — understand existing DTOs, domain models, and request/response interfaces.
3. Read `src/store/apiSlice.ts` — note the current `tagTypes` array and `baseUrl`.
4. Confirm the `Method` enum location (`src/constants/method.ts`).
5. Confirm the `ApiError` shape in `src/store/api.types.ts`.

### Step 2 — Add DTO + Domain Types
Edit `src/store/[feature]/[feature]ApiSlice.types.ts` — append new interfaces:

```typescript
// ─── Raw API DTOs (snake_case) ─────────────────────────────────────────────
// These shapes match what the server returns.
// They MUST NEVER be passed to components — transformResponse maps them to domain models.

export interface GetUserAvatarDto {
  avatar_url: string;
  updated_at: string;   // ISO string from server
}

// ─── Domain model ──────────────────────────────────────────────────────────
export interface UserAvatar {
  avatarUrl: string;
  updatedAt: string;
}

// ─── Request interfaces ────────────────────────────────────────────────────
export interface GetUserAvatarRequest {
  userId: string;
}

export interface UploadUserAvatarRequest {
  userId: string;
  file: File;
}

// ─── Response wrappers (use shared ApiResponse<T>) ─────────────────────────
export interface GetUserAvatarResponse {
  data: UserAvatar;
  message: string;
}

export interface UploadUserAvatarResponse {
  data: UserAvatar;
  message: string;
}
```

Rules:
- Append to the existing file — do not delete or rewrite existing types
- DTOs in snake_case (server shape); domain models in camelCase (what components see)
- Required fields first, optional last
- Wrap responses in `ApiResponse<T>` / `PaginatedResponse<T>` from `@store/api.types` where applicable

### Step 3 — Add DTO Mapper + toApiError Helper (if not already in the slice)
If the slice does not already have a `toApiError` helper, add it at the top of `[feature]ApiSlice.ts`:

```typescript
// ─── toApiError helper ─────────────────────────────────────────────────────
// Always returns the shared ApiError shape — never a one-off { message: string }.
// Re-use this across all endpoints in the file.
const toApiError = (error: { status: number; data?: unknown }): ApiError => ({
  message: (error.data as { message?: string } | undefined)?.message ?? 'Unknown error',
  code:    (error.data as { code?: string }    | undefined)?.code    ?? 'UNKNOWN',
  status:  error.status,
});
```

Add a DTO mapper for each new resource:

```typescript
// ─── DTO → Domain Model mapper ─────────────────────────────────────────────
// This is the ONLY place where raw DTOs are allowed.
// After this boundary everything is the domain model.
const mapDtoToUserAvatar = (dto: GetUserAvatarDto): UserAvatar => ({
  avatarUrl: dto.avatar_url,
  updatedAt: dto.updated_at,
});
```

### Step 4 — Add Endpoints Inside the Existing `injectEndpoints` Call
Edit `src/store/[feature]/[feature]ApiSlice.ts` — add new endpoints **inside** the existing `endpoints: (build) => ({ })` object. Do NOT create a second `injectEndpoints` call.

```typescript
// ── Single resource — individual item tag ──────────────────────────────────
getUserAvatar: build.query<GetUserAvatarResponse, GetUserAvatarRequest>({
  query: ({ userId }) => ({
    url: `/users/${userId}/avatar`,
    method: Method.GET,
  }),
  transformResponse: (dto: GetUserAvatarDto): GetUserAvatarResponse => ({
    data: mapDtoToUserAvatar(dto),
    message: 'OK',
  }),
  transformErrorResponse: toApiError,
  // Individual item tag — invalidated by the upload mutation below
  providesTags: (result, _error, { userId }) => [{ type: 'UserAvatar', id: userId }],
}),

// ── List resource — always include { id: 'LIST' } sentinel ────────────────
// LIST sentinel lets create/delete mutations invalidate the entire list in one tag
getUserAvatarHistory: build.query<{ items: UserAvatar[] }, GetUserAvatarRequest>({
  query: ({ userId }) => ({
    url: `/users/${userId}/avatars`,
    method: Method.GET,
  }),
  transformResponse: (raw: { items: GetUserAvatarDto[] }) => ({
    items: raw.items.map(mapDtoToUserAvatar),
  }),
  transformErrorResponse: toApiError,
  // Sentinel tag + individual item tags — standard list pattern
  providesTags: (result, _error, { userId }) => [
    { type: 'UserAvatar', id: 'LIST' },
    ...(result?.items ?? []).map((_, i) => ({ type: 'UserAvatar' as const, id: `${userId}-${i}` })),
  ],
}),

// ── Mutation — invalidates both item tag and LIST sentinel ─────────────────
uploadUserAvatar: build.mutation<UploadUserAvatarResponse, UploadUserAvatarRequest>({
  query: ({ userId, file }) => {
    const body = new FormData();
    body.append('file', file);
    return {
      url: `/users/${userId}/avatar`,
      method: Method.POST,
      body,
    };
  },
  transformResponse: (dto: GetUserAvatarDto): UploadUserAvatarResponse => ({
    data: mapDtoToUserAvatar(dto),
    message: 'OK',
  }),
  transformErrorResponse: toApiError,
  // Invalidate individual item tag + LIST sentinel so both the detail and list re-fetch
  invalidatesTags: (_result, _error, { userId }) => [
    { type: 'UserAvatar', id: userId },
    { type: 'UserAvatar', id: 'LIST' },
  ],
}),
```

### Step 5 — Export New Hooks
Edit the hook export block at the bottom of `[feature]ApiSlice.ts`:

```typescript
export const {
  // Existing hooks — DO NOT REMOVE
  useGetUserProfileQuery,
  useLazyGetUserProfileQuery,
  useUpdateUserProfileMutation,

  // New hooks — query endpoints: export both useX and useLazyX
  useGetUserAvatarQuery,
  useLazyGetUserAvatarQuery,
  useGetUserAvatarHistoryQuery,
  useLazyGetUserAvatarHistoryQuery,

  // New hooks — mutation endpoints
  useUploadUserAvatarMutation,
} = userProfileApiSlice;
```

### Step 6 — Register New Tag Types
Edit `src/store/apiSlice.ts` — add any new tag type strings to `tagTypes`. Only add tags not already present:

```typescript
export const apiSlice = createApi({
  tagTypes: [
    'User',        // existing
    'UserAvatar',  // NEW
  ],
  // ...
});
```

### Step 7 — Add Tests
Edit or create `src/store/[feature]/tests/[feature]ApiSlice.test.ts`:

```typescript
import { renderHook, waitFor } from '@testing-library/react';
import { createWrapper } from '@utils/test-utils';
import {
  useGetUserAvatarQuery,
  useLazyGetUserAvatarQuery,
  useUploadUserAvatarMutation,
} from '../userProfileApiSlice';

// MSW or jest.mock handles actual HTTP — tests assert on hook shape + state
describe('getUserAvatar', () => {
  it('returns status=success with a mapped UserAvatar domain model', async () => {
    const { result } = renderHook(
      () => useGetUserAvatarQuery({ userId: 'u1' }),
      { wrapper: createWrapper() }
    );
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    // Domain model — camelCase, never snake_case DTO
    expect(result.current.data?.data.avatarUrl).toBeDefined();
    expect(result.current.data?.data).not.toHaveProperty('avatar_url'); // DTO must not leak
  });

  it('exposes useLazyGetUserAvatarQuery hook as a callable function', () => {
    const { result } = renderHook(
      () => useLazyGetUserAvatarQuery(),
      { wrapper: createWrapper() }
    );
    expect(typeof result.current[0]).toBe('function');
  });
});

describe('uploadUserAvatar', () => {
  it('mutation trigger is a callable function', () => {
    const { result } = renderHook(
      () => useUploadUserAvatarMutation(),
      { wrapper: createWrapper() }
    );
    const [trigger] = result.current;
    expect(typeof trigger).toBe('function');
  });
});
```

### Step 8 — Verify
Confirm all changes satisfy:
- [ ] New DTO types in `.types.ts` — separate from domain model, snake_case fields
- [ ] DTO mapper function added — `mapDtoToX`
- [ ] `toApiError` helper present and used on every `transformErrorResponse`
- [ ] New endpoints added inside the **existing** `injectEndpoints` call — not a second call
- [ ] `overrideExisting: false` still present (absence defaults to false but explicit is better)
- [ ] `Method` enum used — no raw `'GET'` / `'POST'` strings
- [ ] `{ id: 'LIST' }` sentinel tag on all list queries
- [ ] `providesTags` on queries; `invalidatesTags` on mutations — invalidates both item + LIST
- [ ] Both `useXQuery` and `useLazyXQuery` exported for each new query
- [ ] New tag types added to `apiSlice.ts` `tagTypes`
- [ ] Tests verify domain model shape (camelCase) and that DTO fields (snake_case) do not leak

---

## HTTP Method + Tag Pattern Reference

| Operation | Method enum | Tag pattern |
|---|---|---|
| Fetch single resource | `Method.GET` | `providesTags: [{ type: 'X', id: item.id }]` |
| Fetch list | `Method.GET` | `providesTags: [{ type: 'X', id: 'LIST' }, ...items]` |
| Create | `Method.POST` | `invalidatesTags: [{ type: 'X', id: 'LIST' }]` |
| Full update | `Method.PUT` | `invalidatesTags: [{ type: 'X', id }, { type: 'X', id: 'LIST' }]` |
| Partial update | `Method.PATCH` | `invalidatesTags: [{ type: 'X', id }]` |
| Delete | `Method.DELETE` | `invalidatesTags: [{ type: 'X', id }, { type: 'X', id: 'LIST' }]` |
- Sub-resource tag: `{ type: '[Feature]SubResource', id: parentId }` — for nested endpoints
