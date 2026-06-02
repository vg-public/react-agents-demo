/**
 * REFERENCE EXAMPLE — userProfileSlice.test.ts
 *
 * Demonstrates:
 *  - Pure reducer tests (no full store required for simple cases)
 *  - makeStore helper for selector tests (avoids importing RootState directly)
 *  - createEntityAdapter: testing upsert, remove, getSelectors
 *  - createSelector: testing memoization (same reference on identical state)
 *  - createAsyncThunk: testing pending / fulfilled / rejected lifecycle
 *  - Discriminated union: type-narrowing assertions inside if-blocks
 */
import { configureStore } from '@reduxjs/toolkit';

import {
  userProfileSlice,
  upsertUsers,
  removeUser,
  setSelectedUser,
  setSelectedUserError,
  setSelectedUserLoading,
  clearSelectedUser,
  resetUserProfile,
  selectAllUsers,
  selectUserById,
  selectActiveUsers,
  selectUserCount,
  selectActiveUserCount,
  selectSelectedUser,
  selectPreferencesState,
  loadUserPreferences,
} from '../store/userProfileSlice';
import type { UserProfile, UserProfileState } from '../store/userProfileSlice.types';
import type { ApiError } from '@store/api.types';

// ─── Helper — minimal store with just this slice ──────────────────────────────
// Avoids coupling tests to the full application store shape.
const makeStore = (preloadedState?: Partial<{ userProfile: UserProfileState }>) =>
  configureStore({
    reducer: { userProfile: userProfileSlice.reducer },
    preloadedState,
  });

// ─── Fixtures ─────────────────────────────────────────────────────────────────
const activeUser: UserProfile = {
  userId: 'u1',
  displayName: 'Alice',
  email: 'alice@example.com',
  avatarUrl: null,
  isActive: true,
};

const inactiveUser: UserProfile = {
  userId: 'u2',
  displayName: 'Bob',
  email: 'bob@example.com',
  avatarUrl: null,
  isActive: false,
};

// ─── createEntityAdapter — reducer tests ─────────────────────────────────────
describe('userProfileSlice — entity adapter reducers', () => {
  it('upsertUsers adds multiple users to the normalized store', () => {
    // Arrange
    const store = makeStore();

    // Act
    store.dispatch(upsertUsers([activeUser, inactiveUser]));

    // Assert
    expect(selectAllUsers(store.getState())).toHaveLength(2);
    expect(selectUserById(store.getState(), 'u1')).toEqual(activeUser);
    expect(selectUserById(store.getState(), 'u2')).toEqual(inactiveUser);
  });

  it('upsertUsers replaces an existing user (upsert = add-or-replace)', () => {
    // Arrange
    const store = makeStore();
    store.dispatch(upsertUsers([activeUser]));
    const updated: UserProfile = { ...activeUser, displayName: 'Alice Updated' };

    // Act
    store.dispatch(upsertUsers([updated]));

    // Assert
    expect(selectUserById(store.getState(), 'u1')?.displayName).toBe('Alice Updated');
    expect(selectAllUsers(store.getState())).toHaveLength(1);
  });

  it('removeUser removes a user by userId', () => {
    // Arrange
    const store = makeStore();
    store.dispatch(upsertUsers([activeUser, inactiveUser]));

    // Act
    store.dispatch(removeUser('u1'));

    // Assert
    expect(selectAllUsers(store.getState())).toHaveLength(1);
    expect(selectUserById(store.getState(), 'u1')).toBeUndefined();
  });
});

// ─── Discriminated union state — reducer tests ────────────────────────────────
describe('userProfileSlice — selectedUser discriminated union', () => {
  it('starts in idle state', () => {
    const store = makeStore();
    expect(selectSelectedUser(store.getState()).status).toBe('idle');
  });

  it('setSelectedUserLoading transitions to loading', () => {
    const store = makeStore();
    store.dispatch(setSelectedUserLoading());
    expect(selectSelectedUser(store.getState()).status).toBe('loading');
  });

  it('setSelectedUser transitions to success with data', () => {
    // Arrange
    const store = makeStore();

    // Act
    store.dispatch(setSelectedUser({ user: activeUser }));

    // Assert — discriminated union narrows the type inside the if-block
    const selected = selectSelectedUser(store.getState());
    expect(selected.status).toBe('success');
    if (selected.status === 'success') {
      expect(selected.data).toEqual(activeUser);
    }
  });

  it('setSelectedUserError transitions to error with ApiError', () => {
    // Arrange
    const error: ApiError = { message: 'Not found', code: '404', status: 404 };
    const store = makeStore();

    // Act
    store.dispatch(setSelectedUserError({ error }));

    // Assert
    const selected = selectSelectedUser(store.getState());
    expect(selected.status).toBe('error');
    if (selected.status === 'error') {
      expect(selected.error).toEqual(error);
    }
  });

  it('clearSelectedUser resets selectedUser to idle', () => {
    // Arrange
    const store = makeStore();
    store.dispatch(setSelectedUser({ user: activeUser }));

    // Act
    store.dispatch(clearSelectedUser());

    // Assert
    expect(selectSelectedUser(store.getState()).status).toBe('idle');
  });
});

// ─── resetUserProfile ─────────────────────────────────────────────────────────
describe('userProfileSlice — resetUserProfile', () => {
  it('restores the entire slice to initialState', () => {
    // Arrange
    const store = makeStore();
    store.dispatch(upsertUsers([activeUser, inactiveUser]));
    store.dispatch(setSelectedUser({ user: activeUser }));

    // Act
    store.dispatch(resetUserProfile());

    // Assert
    const state = store.getState();
    expect(selectAllUsers(state)).toHaveLength(0);
    expect(selectSelectedUser(state).status).toBe('idle');
    expect(selectPreferencesState(state).status).toBe('idle');
  });
});

// ─── createSelector — memoization tests ──────────────────────────────────────
describe('userProfileSlice — createSelector memoization', () => {
  it('selectActiveUsers returns only active users', () => {
    // Arrange
    const store = makeStore();
    store.dispatch(upsertUsers([activeUser, inactiveUser]));

    // Act & Assert
    const active = selectActiveUsers(store.getState());
    expect(active).toHaveLength(1);
    expect(active[0].userId).toBe('u1');
  });

  it('selectUserCount returns total number of users', () => {
    const store = makeStore();
    store.dispatch(upsertUsers([activeUser, inactiveUser]));
    expect(selectUserCount(store.getState())).toBe(2);
  });

  it('selectActiveUserCount returns count of active users only', () => {
    const store = makeStore();
    store.dispatch(upsertUsers([activeUser, inactiveUser]));
    expect(selectActiveUserCount(store.getState())).toBe(1);
  });

  it('selectActiveUsers is memoized — returns the same reference when state is unchanged', () => {
    // Arrange
    const store = makeStore();
    store.dispatch(upsertUsers([activeUser]));

    // Act — call twice without any state change
    const first  = selectActiveUsers(store.getState());
    const second = selectActiveUsers(store.getState());

    // Assert — referential equality proves no recomputation occurred
    expect(first).toBe(second);
  });

  it('selectActiveUsers recomputes when the users collection changes', () => {
    // Arrange
    const store = makeStore();
    store.dispatch(upsertUsers([activeUser]));
    const before = selectActiveUsers(store.getState());

    // Act — mutate state
    store.dispatch(upsertUsers([inactiveUser]));
    const after = selectActiveUsers(store.getState());

    // Assert — different reference (selector recomputed)
    expect(after).not.toBe(before);
    expect(after).toHaveLength(1); // still 1 — inactiveUser is not active
  });
});

// ─── createAsyncThunk lifecycle — extraReducers tests ─────────────────────────
describe('userProfileSlice — loadUserPreferences (createAsyncThunk)', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('transitions to loading state on pending', async () => {
    // Arrange
    const store = makeStore();
    const promise = store.dispatch(loadUserPreferences('u1'));

    // Assert — synchronously check the pending state before awaiting
    expect(selectPreferencesState(store.getState()).status).toBe('loading');

    await promise;
  });

  it('transitions to success with parsed preferences on fulfilled', async () => {
    // Arrange
    const prefs = { theme: 'dark', language: 'fr', notificationsEnabled: false } as const;
    localStorage.setItem('prefs:u1', JSON.stringify(prefs));
    const store = makeStore();

    // Act
    await store.dispatch(loadUserPreferences('u1'));

    // Assert
    const prefsState = selectPreferencesState(store.getState());
    expect(prefsState.status).toBe('success');
    if (prefsState.status === 'success') {
      expect(prefsState.data).toEqual(prefs);
    }
  });

  it('uses default light preferences when localStorage key is absent', async () => {
    // Arrange
    const store = makeStore();

    // Act
    await store.dispatch(loadUserPreferences('u1'));

    // Assert
    const prefsState = selectPreferencesState(store.getState());
    expect(prefsState.status).toBe('success');
    if (prefsState.status === 'success') {
      expect(prefsState.data.theme).toBe('light');
    }
  });

  it('transitions to error state when JSON.parse throws (rejected path)', async () => {
    // Arrange
    localStorage.setItem('prefs:u1', 'NOT_VALID_JSON{{{{');
    const store = makeStore();

    // Act
    await store.dispatch(loadUserPreferences('u1'));

    // Assert
    const prefsState = selectPreferencesState(store.getState());
    expect(prefsState.status).toBe('error');
    if (prefsState.status === 'error') {
      expect(prefsState.error.code).toBe('PREFS_LOAD_FAILED');
    }
  });
});
