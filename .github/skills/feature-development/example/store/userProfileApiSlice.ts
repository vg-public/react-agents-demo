/**
 * REFERENCE EXAMPLE — userProfileApiSlice.ts
 *
 * Demonstrates:
 *  - DTO → Domain Model separation via transformResponse (DTO never leaves this file)
 *  - transformErrorResponse always returns ApiError from api.types.ts
 *  - LIST sentinel tag on list queries for correct cache invalidation
 *  - Individual item tags on single-resource queries
 *  - Mutations invalidate both LIST + specific item tags
 *  - Export both useXQuery + useLazyXQuery per query endpoint
 */
import { Method } from '@root/constants/method';
import { apiSlice } from '@store/apiSlice';
import type {
  GetUserProfileDto,
  UserProfile,
  GetUserProfileRequest,
  GetUserProfileResponse,
  GetUsersRequest,
  GetUsersResponse,
  UpdateUserProfileRequest,
  UpdateUserProfileResponse,
  ApiError,
} from './userProfileApiSlice.types';

// ─── DTO → Domain Model mapper ────────────────────────────────────────────────
// This is the ONLY place where raw DTOs (snake_case) are allowed.
// After this boundary, everything is the domain model (camelCase).
const mapDtoToUserProfile = (dto: GetUserProfileDto): UserProfile => ({
  userId: dto.user_id,
  displayName: dto.display_name,
  email: dto.email_address,
  avatarUrl: dto.avatar_url,
  isActive: dto.is_active,
});

// ─── transformErrorResponse helper ───────────────────────────────────────────
// Always returns ApiError — never a one-off { message: string } shape.
const toApiError = (error: { status: number; data?: unknown }): ApiError => ({
  message: (error.data as { message?: string } | undefined)?.message ?? 'Unknown error',
  code: (error.data as { code?: string } | undefined)?.code ?? 'UNKNOWN',
  status: error.status,
});

// ─── Injected endpoints ───────────────────────────────────────────────────────
export const userProfileApiSlice = apiSlice.injectEndpoints({
  overrideExisting: false,
  endpoints: (build) => ({

    // ── Single user — provides individual item tag ──
    getUserProfile: build.query<GetUserProfileResponse, GetUserProfileRequest>({
      query: ({ userId }) => ({
        url: `/users/${userId}`,
        method: Method.GET,
      }),
      // transformResponse: maps DTO → domain model at the API boundary
      transformResponse: (dto: GetUserProfileDto): GetUserProfileResponse => ({
        data: mapDtoToUserProfile(dto),
        message: 'OK',
      }),
      transformErrorResponse: toApiError,
      providesTags: (result, error, { userId }) => [{ type: 'User', id: userId }],
    }),

    // ── List — always provides { id: 'LIST' } sentinel + individual item tags ──
    // The LIST sentinel allows CREATE / DELETE mutations to invalidate the whole list.
    getUsers: build.query<GetUsersResponse, GetUsersRequest>({
      query: ({ page, pageSize, activeOnly }) => ({
        url: '/users',
        method: Method.GET,
        params: { page, pageSize, activeOnly },
      }),
      transformResponse: (raw: {
        items: GetUserProfileDto[];
        total: number;
        page: number;
        pageSize: number;
      }): GetUsersResponse => ({
        items: raw.items.map(mapDtoToUserProfile),
        total: raw.total,
        page: raw.page,
        pageSize: raw.pageSize,
      }),
      transformErrorResponse: toApiError,
      providesTags: (result) =>
        result
          ? [
              { type: 'User', id: 'LIST' },
              ...result.items.map(({ userId }) => ({ type: 'User' as const, id: userId })),
            ]
          : [{ type: 'User', id: 'LIST' }],
    }),

    // ── Mutation — invalidates LIST sentinel + the specific item ──
    updateUserProfile: build.mutation<UpdateUserProfileResponse, UpdateUserProfileRequest>({
      query: ({ userId, ...body }) => ({
        url: `/users/${userId}`,
        method: Method.PATCH,
        body,
      }),
      transformResponse: (dto: GetUserProfileDto): UpdateUserProfileResponse => ({
        data: mapDtoToUserProfile(dto),
        message: 'Profile updated',
      }),
      transformErrorResponse: toApiError,
      // Invalidate LIST (re-fetches the list) + specific item (re-fetches the detail view)
      invalidatesTags: (result, error, { userId }) => [
        { type: 'User', id: 'LIST' },
        { type: 'User', id: userId },
      ],
    }),
  }),
});

// Export both useXQuery and useLazyXQuery for every query endpoint (project rule)
export const {
  useGetUserProfileQuery,
  useLazyGetUserProfileQuery,
  useGetUsersQuery,
  useLazyGetUsersQuery,
  useUpdateUserProfileMutation,
} = userProfileApiSlice;
