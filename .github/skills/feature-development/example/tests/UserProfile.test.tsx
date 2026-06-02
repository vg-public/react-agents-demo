/**
 * REFERENCE EXAMPLE — UserProfile.test.tsx
 *
 * Demonstrates:
 *  - renderWithProvider wrapper for all component tests
 *  - typed jest.mock() for RTK Query hooks at module scope
 *  - jest.mocked() to get typed mock references
 *  - AAA pattern (Arrange / Act / Assert) with blank-line separation
 *  - userEvent for all interactions (never fireEvent)
 *  - Testing all 4 discriminated union states: idle, loading, error, success
 *  - Testing callback props (onUpdateSuccess)
 */
import React from 'react';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { renderWithProvider } from '@utils/test-utils';
import {
  useGetUserProfileQuery,
  useUpdateUserProfileMutation,
} from '@store/userProfile/userProfileApiSlice';
import { UserProfileCard } from '../UserProfile';
import type { UserProfile } from '@store/userProfile/userProfileApiSlice.types';

// Typed mocks — jest.mock must be called at module scope (not inside describe/it)
jest.mock('@store/userProfile/userProfileApiSlice');

const mockUseGetUserProfileQuery  = jest.mocked(useGetUserProfileQuery);
const mockUseUpdateUserProfileMutation = jest.mocked(useUpdateUserProfileMutation);

// ─── Shared fixtures ──────────────────────────────────────────────────────────
const mockUser: UserProfile = {
  userId: 'user-001',
  displayName: 'Jane Doe',
  email: 'jane@example.com',
  avatarUrl: null,
  isActive: true,
};

const mockSuccessQueryResult = {
  isLoading: false,
  isError: false,
  data: { data: mockUser, message: 'OK' },
  error: undefined,
} as ReturnType<typeof useGetUserProfileQuery>;

const mockIdleMutationTuple = [
  jest.fn().mockResolvedValue({ data: { data: mockUser, message: 'Profile updated' } }),
  { isLoading: false } as ReturnType<typeof useUpdateUserProfileMutation>[1],
] as ReturnType<typeof useUpdateUserProfileMutation>;

// ─── Test setup ───────────────────────────────────────────────────────────────
describe('UserProfileCard', () => {
  beforeEach(() => {
    mockUseUpdateUserProfileMutation.mockReturnValue(mockIdleMutationTuple);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  // ── Loading state ──────────────────────────────────────────────────────────
  it('renders aria-busy loading indicator when fetching', () => {
    // Arrange
    mockUseGetUserProfileQuery.mockReturnValue({
      isLoading: true,
      isError: false,
      data: undefined,
      error: undefined,
    } as ReturnType<typeof useGetUserProfileQuery>);

    // Act
    renderWithProvider(<UserProfileCard userId="user-001" />);

    // Assert
    expect(screen.getByTestId('user-profile-card')).toHaveAttribute('aria-busy', 'true');
  });

  // ── Error state ────────────────────────────────────────────────────────────
  it('renders an accessible error alert when the query fails', () => {
    // Arrange
    mockUseGetUserProfileQuery.mockReturnValue({
      isLoading: false,
      isError: true,
      data: undefined,
      error: { message: 'Not found', code: '404', status: 404 },
    } as ReturnType<typeof useGetUserProfileQuery>);

    // Act
    renderWithProvider(<UserProfileCard userId="user-001" />);

    // Assert
    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByTestId('user-profile-card-error-message')).toHaveTextContent(
      /Failed to load profile/i
    );
  });

  // ── Success state ──────────────────────────────────────────────────────────
  it('renders user display name and email on success', () => {
    // Arrange
    mockUseGetUserProfileQuery.mockReturnValue(mockSuccessQueryResult);

    // Act
    renderWithProvider(<UserProfileCard userId="user-001" />);

    // Assert
    expect(screen.getByTestId('user-profile-card-name')).toHaveTextContent('Jane Doe');
    expect(screen.getByTestId('user-profile-card-email')).toHaveTextContent('jane@example.com');
  });

  it('renders the save button in success state', () => {
    // Arrange
    mockUseGetUserProfileQuery.mockReturnValue(mockSuccessQueryResult);

    // Act
    renderWithProvider(<UserProfileCard userId="user-001" />);

    // Assert
    expect(screen.getByTestId('user-profile-card-save-btn')).toBeEnabled();
  });

  // ── Interaction ────────────────────────────────────────────────────────────
  it('calls onUpdateSuccess with the updated user after save', async () => {
    // Arrange
    const onUpdateSuccess = jest.fn();
    mockUseGetUserProfileQuery.mockReturnValue(mockSuccessQueryResult);

    // Act
    renderWithProvider(
      <UserProfileCard userId="user-001" onUpdateSuccess={onUpdateSuccess} />
    );
    await userEvent.click(screen.getByTestId('user-profile-card-save-btn'));

    // Assert
    expect(onUpdateSuccess).toHaveBeenCalledTimes(1);
    expect(onUpdateSuccess).toHaveBeenCalledWith(mockUser);
  });

  it('disables the save button while a mutation is in flight', () => {
    // Arrange
    mockUseGetUserProfileQuery.mockReturnValue(mockSuccessQueryResult);
    mockUseUpdateUserProfileMutation.mockReturnValue([
      jest.fn(),
      { isLoading: true } as ReturnType<typeof useUpdateUserProfileMutation>[1],
    ]);

    // Act
    renderWithProvider(<UserProfileCard userId="user-001" />);

    // Assert
    expect(screen.getByTestId('user-profile-card-save-btn')).toBeDisabled();
    expect(screen.getByTestId('user-profile-card-save-btn')).toHaveTextContent('Saving…');
  });

  // ── Custom test ID ─────────────────────────────────────────────────────────
  it('applies a custom data-testid when provided', () => {
    // Arrange
    mockUseGetUserProfileQuery.mockReturnValue({
      isLoading: true,
      isError: false,
      data: undefined,
      error: undefined,
    } as ReturnType<typeof useGetUserProfileQuery>);

    // Act
    renderWithProvider(
      <UserProfileCard userId="user-001" data-testid="my-custom-card" />
    );

    // Assert
    expect(screen.getByTestId('my-custom-card')).toBeInTheDocument();
  });
});
