/**
 * REFERENCE EXAMPLE — UserProfile.types.ts
 *
 * Demonstrates:
 *  - [Name]Props interface — required props first, optional last
 *  - Importing domain models (not DTOs) from the store layer
 *  - data-testid override pattern
 */
import type { UserProfile } from '@store/userProfile/userProfileApiSlice.types';

export interface UserProfileCardProps {
  /** ID of the user to display. The component fetches the data itself via RTK Query. */
  userId: string;
  /** Called after a successful profile update with the updated domain model. */
  onUpdateSuccess?: (updated: UserProfile) => void;
  /** Override the root element's data-testid. Defaults to "user-profile-card". */
  'data-testid'?: string;
}
