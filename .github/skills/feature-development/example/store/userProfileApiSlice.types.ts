/**
 * REFERENCE EXAMPLE — userProfileApiSlice.types.ts
 *
 * Demonstrates:
 *  - Raw API DTOs (snake_case) — stay inside transformResponse, never reach components
 *  - Domain model (camelCase) — what components and selectors consume
 *  - Request / Response interfaces using shared ApiResponse<T> / PaginatedResponse<T>
 *  - ApiError re-exported from a single feature location
 */
import type { ApiResponse, PaginatedResponse, ApiError } from '@store/api.types';

// ─── Raw API DTOs ─────────────────────────────────────────────────────────────
// These shapes match exactly what the server returns.
// They must NEVER be passed to components — transformResponse maps them to domain models.

export interface GetUserProfileDto {
  user_id: string;
  display_name: string;
  email_address: string;
  avatar_url: string | null;
  is_active: boolean;
}

// ─── Domain model ─────────────────────────────────────────────────────────────
// camelCase, fully typed. This is what everything above the store layer sees.

export interface UserProfile {
  userId: string;
  displayName: string;
  email: string;
  avatarUrl: string | null;
  isActive: boolean;
}

// ─── Request interfaces (suffix: Request) ────────────────────────────────────

export interface GetUserProfileRequest {
  userId: string;
}

export interface GetUsersRequest {
  page: number;
  pageSize: number;
  activeOnly?: boolean;
}

export interface UpdateUserProfileRequest {
  userId: string;
  displayName?: string;
  avatarUrl?: string | null;
}

// ─── Response interfaces (use shared wrappers from api.types.ts) ──────────────
// Single resource → ApiResponse<T>
// Paginated list   → PaginatedResponse<T>

export type GetUserProfileResponse = ApiResponse<UserProfile>;
export type GetUsersResponse = PaginatedResponse<UserProfile>;
export type UpdateUserProfileResponse = ApiResponse<UserProfile>;

// Re-export ApiError so feature consumers import from one place
export type { ApiError };
