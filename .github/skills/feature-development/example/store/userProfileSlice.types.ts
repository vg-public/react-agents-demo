/**
 * REFERENCE EXAMPLE — userProfileSlice.types.ts
 *
 * Demonstrates:
 *  - EntityState<T> for a normalized entity collection
 *  - Discriminated union for single-item async state (replaces boolean flags)
 *  - Payload types for all reducer actions
 *  - Non-HTTP side effect state (localStorage preferences via createAsyncThunk)
 */
import type { EntityState } from '@reduxjs/toolkit';
import type { ApiError } from '@store/api.types';

// ─── Domain model ─────────────────────────────────────────────────────────────
// This is the internal shape components and selectors consume — not the raw DTO.
export interface UserProfile {
  userId: string;
  displayName: string;
  email: string;
  avatarUrl: string | null;
  isActive: boolean;
}

// ─── Normalized entity collection ─────────────────────────────────────────────
// createEntityAdapter produces EntityState<UserProfile, string>: { ids, entities }
export type UserListState = EntityState<UserProfile, string>;

// ─── Discriminated union — single selected user ───────────────────────────────
// Use this pattern instead of multiple boolean flags (isLoading, isError, data | null).
// TypeScript narrows the type automatically in each switch branch.
export type SelectedUserState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'success'; data: UserProfile }
  | { status: 'error'; error: ApiError };

// ─── Non-HTTP preferences (loaded from localStorage) ──────────────────────────
export interface UserPreferences {
  theme: 'light' | 'dark';
  language: string;
  notificationsEnabled: boolean;
}

// Discriminated union for the preferences async state
export type PreferencesState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'success'; data: UserPreferences }
  | { status: 'error'; error: ApiError };

// ─── Root slice state ─────────────────────────────────────────────────────────
export interface UserProfileState {
  /** Normalized entity collection — managed by createEntityAdapter */
  users: UserListState;
  /** Currently viewed user — discriminated union async state */
  selectedUser: SelectedUserState;
  /** User preferences loaded from localStorage via createAsyncThunk */
  preferencesState: PreferencesState;
}

// ─── Payload types for reducer actions ────────────────────────────────────────
export interface SetSelectedUserPayload {
  user: UserProfile;
}

export interface SetSelectedUserErrorPayload {
  error: ApiError;
}
