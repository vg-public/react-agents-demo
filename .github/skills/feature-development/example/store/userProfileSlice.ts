/**
 * REFERENCE EXAMPLE — userProfileSlice.ts
 *
 * Demonstrates ALL four RTK slice patterns together:
 *  1. createEntityAdapter — normalized user list (ids + entities map)
 *  2. createSelector      — memoized derived state (selectActiveUsers)
 *  3. createAsyncThunk    — non-HTTP side effect (localStorage preferences)
 *  4. extraReducers       — maps thunk lifecycle to discriminated union state
 *
 * Rules enforced:
 *  - reset[Feature] action present (navigation cleanup)
 *  - Present-tense verb naming: upsertUsers, removeUser, setSelectedUser, clearSelectedUser
 *  - Immer: reducers either mutate OR return — never both
 *  - createAsyncThunk<ReturnType, ArgType, { rejectValue: ApiError }> typed signature
 */
import {
  createAsyncThunk,
  createEntityAdapter,
  createSelector,
  createSlice,
  type PayloadAction,
} from '@reduxjs/toolkit';
import type { RootState } from '@store/store';
import type { ApiError } from '@store/api.types';
import type {
  UserProfile,
  UserProfileState,
  SetSelectedUserPayload,
  SetSelectedUserErrorPayload,
  UserPreferences,
} from './userProfileSlice.types';

// ─── 1. createEntityAdapter ───────────────────────────────────────────────────
// Manages { ids: string[], entities: Record<string, UserProfile> }.
// Use whenever a slice stores a keyed collection — never hand-roll byId/allIds maps.
const userAdapter = createEntityAdapter<UserProfile>({
  selectId: (user) => user.userId,
  sortComparer: (a, b) => a.displayName.localeCompare(b.displayName),
});

// ─── 2. createAsyncThunk — non-HTTP only (localStorage) ──────────────────────
// RTK Query handles ALL HTTP. createAsyncThunk is ONLY for non-HTTP side effects:
// localStorage, IndexedDB, device APIs, Web Workers.
//
// Typed signature: createAsyncThunk<ReturnType, ArgType, { rejectValue: ErrorType }>
export const loadUserPreferences = createAsyncThunk<
  UserPreferences,           // type of action.payload on fulfilled
  string,                    // argument type (userId)
  { rejectValue: ApiError }  // typed rejection value
>(
  'userProfile/loadPreferences',
  async (userId, thunkAPI) => {
    try {
      const stored = localStorage.getItem(`prefs:${userId}`);
      if (!stored) {
        return {
          theme: 'light',
          language: 'en',
          notificationsEnabled: true,
        } satisfies UserPreferences;
      }
      return JSON.parse(stored) as UserPreferences;
    } catch {
      // rejectWithValue produces a typed rejected action payload consumed by extraReducers
      return thunkAPI.rejectWithValue({
        message: 'Failed to load preferences from storage',
        code: 'PREFS_LOAD_FAILED',
        status: 0,
      });
    }
  }
);

// ─── 3. Initial state ─────────────────────────────────────────────────────────
const initialState: UserProfileState = {
  users: userAdapter.getInitialState(),     // { ids: [], entities: {} }
  selectedUser: { status: 'idle' },
  preferencesState: { status: 'idle' },
};

// ─── 4. Slice ─────────────────────────────────────────────────────────────────
export const userProfileSlice = createSlice({
  name: 'userProfile',
  initialState,
  reducers: {
    // Entity adapter helpers called inside reducers
    upsertUsers(state, action: PayloadAction<UserProfile[]>): void {
      userAdapter.upsertMany(state.users, action.payload);
    },
    removeUser(state, action: PayloadAction<string>): void {
      userAdapter.removeOne(state.users, action.payload);
    },

    // Discriminated union transitions — explicit state machine for selected user
    setSelectedUserLoading(state): void {
      state.selectedUser = { status: 'loading' };
    },
    setSelectedUser(state, action: PayloadAction<SetSelectedUserPayload>): void {
      state.selectedUser = { status: 'success', data: action.payload.user };
    },
    setSelectedUserError(state, action: PayloadAction<SetSelectedUserErrorPayload>): void {
      state.selectedUser = { status: 'error', error: action.payload.error };
    },
    clearSelectedUser(state): void {
      state.selectedUser = { status: 'idle' };
    },

    // Required reset action — every slice must have this for navigation / unmount cleanup
    // Rule: return new value (don't mutate) when replacing state entirely
    resetUserProfile(): UserProfileState {
      return initialState;
    },
  },

  // ─── extraReducers — maps createAsyncThunk lifecycle to discriminated union ──
  // builder.addCase for each phase: pending → loading, fulfilled → success, rejected → error
  extraReducers: (builder) => {
    builder
      .addCase(loadUserPreferences.pending, (state): void => {
        state.preferencesState = { status: 'loading' };
      })
      .addCase(loadUserPreferences.fulfilled, (state, action): void => {
        state.preferencesState = { status: 'success', data: action.payload };
      })
      .addCase(loadUserPreferences.rejected, (state, action): void => {
        // action.payload is typed as ApiError | undefined (from rejectValue)
        state.preferencesState = {
          status: 'error',
          error: action.payload ?? { message: 'Unknown error', code: 'UNKNOWN', status: 0 },
        };
      });
  },
});

export const {
  upsertUsers,
  removeUser,
  setSelectedUserLoading,
  setSelectedUser,
  setSelectedUserError,
  clearSelectedUser,
  resetUserProfile,
} = userProfileSlice.actions;

// ─── 5. Entity adapter selectors ─────────────────────────────────────────────
// getSelectors() returns memoized: selectAll, selectById, selectIds, selectEntities, selectTotal
const { selectAll: selectAllUsers, selectById: selectUserById } =
  userAdapter.getSelectors<RootState>((state) => state.userProfile.users);

export { selectAllUsers, selectUserById };

// Simple raw-state selectors (inputs for createSelector)
export const selectSelectedUser = (state: RootState): UserProfileState['selectedUser'] =>
  state.userProfile.selectedUser;

export const selectPreferencesState = (state: RootState): UserProfileState['preferencesState'] =>
  state.userProfile.preferencesState;

// ─── 6. createSelector — memoized derived state ───────────────────────────────
// Rule: any .filter()/.map()/.sort()/.reduce() on state MUST use createSelector.
// Plain selector functions are NOT memoized — they re-run on every useSelector call.

export const selectActiveUsers = createSelector(
  [selectAllUsers],
  (users): UserProfile[] => users.filter((u) => u.isActive)
);

export const selectUserCount = createSelector(
  [selectAllUsers],
  (users): number => users.length
);

export const selectActiveUserCount = createSelector(
  [selectActiveUsers],
  (activeUsers): number => activeUsers.length
);
