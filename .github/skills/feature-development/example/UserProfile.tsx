/**
 * REFERENCE EXAMPLE — UserProfile.tsx
 *
 * Demonstrates:
 *  - React.memo + displayName
 *  - RTK Query hooks (useGetUserProfileQuery, useUpdateUserProfileMutation)
 *  - useAppSelector for Redux slice state (selectPreferencesState)
 *  - useMemo to derive discriminated union state from RTK Query flags
 *  - Exhaustive switch over discriminated union — assertNever as the default case
 *  - data-testid on root element and all interactive children
 *  - Async event handler pattern: void handleSave().catch()
 *  - classnames for conditional class application
 *  - Named export only (no default export)
 */
import React, { useMemo } from 'react';
import type { FC } from 'react';
import classnames from 'classnames';

import { useAppSelector } from '@store/hooks';
import {
  useGetUserProfileQuery,
  useUpdateUserProfileMutation,
} from '@store/userProfile/userProfileApiSlice';
import { selectPreferencesState } from '@store/userProfile/userProfileSlice';
import { assertNever } from '@utils/assertNever';
import type { UserProfileCardProps } from './UserProfile.types';
import type { ApiError } from '@store/api.types';
import styles from './UserProfile.module.scss';

// ─── Discriminated union state ────────────────────────────────────────────────
// Derived from RTK Query flags — represents the 4 exhaustive states.
// Use this pattern instead of multiple booleans (isLoading, isError, data | null).
type ViewState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'success'; data: NonNullable<ReturnType<typeof useGetUserProfileQuery>['data']>['data'] }
  | { status: 'error'; error: ApiError | undefined };

const UserProfileCard: FC<UserProfileCardProps> = React.memo(({
  userId,
  onUpdateSuccess,
  'data-testid': testId = 'user-profile-card',
}) => {
  const preferencesState = useAppSelector(selectPreferencesState);

  const {
    data: profileResponse,
    isLoading,
    isError,
    error,
  } = useGetUserProfileQuery({ userId });

  const [updateProfile, { isLoading: isSaving }] = useUpdateUserProfileMutation();

  // Derive a single discriminated union from RTK Query's multiple flags.
  // useMemo ensures this only recomputes when the inputs change.
  const viewState = useMemo((): ViewState => {
    if (isLoading) return { status: 'loading' };
    if (isError)   return { status: 'error', error: error as ApiError | undefined };
    if (profileResponse) return { status: 'success', data: profileResponse.data };
    return { status: 'idle' };
  }, [isLoading, isError, error, profileResponse]);

  const isDark =
    preferencesState.status === 'success' && preferencesState.data.theme === 'dark';

  // Exhaustive switch — TypeScript narrows the type in each branch.
  // assertNever in the default case produces a compile error if a new status is added
  // but not handled here.
  switch (viewState.status) {
    case 'idle':
      return (
        <div
          data-testid={testId}
          className={styles['user-profile-card--idle']}
        />
      );

    case 'loading':
      return (
        <div
          data-testid={testId}
          className={styles['user-profile-card--loading']}
          aria-busy="true"
          aria-live="polite"
        >
          <span className="sr-only">Loading profile…</span>
        </div>
      );

    case 'error':
      return (
        <div
          data-testid={testId}
          className={styles['user-profile-card--error']}
          role="alert"
          aria-live="assertive"
        >
          <p data-testid={`${testId}-error-message`}>
            Failed to load profile. Please try again.
          </p>
        </div>
      );

    case 'success': {
      const { data: user } = viewState;

      const cardClass = classnames(
        styles['user-profile-card'],
        isDark && styles['user-profile-card--dark']
      );

      // Async handler: always void the returned Promise at call site
      const handleSave = async (): Promise<void> => {
        const result = await updateProfile({ userId, displayName: user.displayName });
        if ('data' in result) {
          onUpdateSuccess?.(result.data.data);
        }
      };

      return (
        <article
          className={cardClass}
          data-testid={testId}
          aria-label={`Profile: ${user.displayName}`}
        >
          <h2
            className={styles['user-profile-card__name']}
            data-testid={`${testId}-name`}
          >
            {user.displayName}
          </h2>

          <p
            className={styles['user-profile-card__email']}
            data-testid={`${testId}-email`}
          >
            {user.email}
          </p>

          <button
            type="button"
            className={styles['user-profile-card__save-btn']}
            data-testid={`${testId}-save-btn`}
            disabled={isSaving}
            aria-disabled={isSaving}
            // void at call site — floating promise rule
            onClick={(): void => { void handleSave(); }}
          >
            {isSaving ? 'Saving…' : 'Save'}
          </button>
        </article>
      );
    }

    default:
      return assertNever(viewState);
  }
});

UserProfileCard.displayName = 'UserProfileCard';

// Named export only — no default export
export { UserProfileCard };
