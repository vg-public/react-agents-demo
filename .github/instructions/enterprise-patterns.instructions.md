---
description: "Enterprise React coding patterns. Use when creating any TypeScript/React file. Covers barrel exports, Error Boundary wrapping, useId for form labels, environment variable typing, feature folder structure, and component composition patterns for professional enterprise projects."
applyTo: "**/*.{ts,tsx}"
---

# Enterprise React Patterns

## Feature Folder Structure

Every feature is self-contained. Nothing leaks out except through a barrel `index.ts`:

```
src/
  components/
    UserCard/
      index.ts                  ← barrel export — the only public interface
      UserCard.tsx
      UserCard.types.ts
      UserCard.module.scss
      tests/
        UserCard.test.tsx
  store/
    user/
      index.ts                  ← barrel export for the feature's public API
      userSlice.ts
      userSlice.types.ts
      userApiSlice.ts
      userApiSlice.types.ts
      tests/
  hooks/
    useUserProfile/
      index.ts
      useUserProfile.ts
      useUserProfile.types.ts
      tests/
```

## Barrel Exports — `index.ts` per Feature

Every feature folder must have an `index.ts` that controls its public API. Consumers always import from the folder, never from the implementation file:

```typescript
// src/components/UserCard/index.ts
export { UserCard } from './UserCard';
export type { UserCardProps } from './UserCard.types';

// GOOD — consumer imports from folder
import { UserCard } from '@components/UserCard';

// BAD — consumer reaches into implementation detail
import { UserCard } from '@components/UserCard/UserCard';
```

**Rule**: If a symbol is not exported from `index.ts`, it is private to the feature. No cross-feature direct file imports.

## Error Boundaries

Every route-level component and every component that fetches async data must be wrapped with an `ErrorBoundary` and a `Suspense` boundary:

```tsx
import { lazy, Suspense } from 'react';
import { ErrorBoundary } from 'react-error-boundary';
import { LoadingSpinner } from '@components/LoadingSpinner';
import { ErrorFallback } from '@components/ErrorFallback';

const UserDashboard = lazy(() => import('@components/UserDashboard'));

// In the router or parent layout:
<ErrorBoundary FallbackComponent={ErrorFallback} onReset={resetErrorBoundary}>
  <Suspense fallback={<LoadingSpinner data-testid="user-dashboard-loader" />}>
    <UserDashboard />
  </Suspense>
</ErrorBoundary>
```

**`ErrorFallback` must:**
- Display a human-readable message (not a stack trace)
- Provide a retry/reset action button
- Have `data-testid="error-fallback"` and `role="alert"`

## `useId()` for Form Label Associations

Never hardcode HTML `id` attributes on form elements — they collide when a component is rendered more than once on the same page. Use React's `useId()` hook:

```tsx
import { useId } from 'react';

const EmailInput: FC<EmailInputProps> = React.memo(({ value, onChange, error }) => {
  const inputId = useId();
  const errorId = useId();

  return (
    <div className={styles['email-input']}>
      <label htmlFor={inputId}>Email address</label>
      <input
        id={inputId}
        type="email"
        value={value}
        onChange={onChange}
        aria-describedby={error ? errorId : undefined}
        aria-invalid={!!error}
        data-testid="email-input"
      />
      {error && (
        <span id={errorId} role="alert" aria-live="polite" data-testid="email-input-error">
          {error}
        </span>
      )}
    </div>
  );
});
```

**Rule**: `useId()` is the only permitted source of form element IDs. Never `Math.random()`, `Date.now()`, or static string IDs.

## Environment Variable Typing

Extend Vite's `ImportMetaEnv` in `src/vite-env.d.ts` with all required variables. Never access `import.meta.env.VITE_*` directly in components or store files — always go through a validated config module:

```typescript
// src/vite-env.d.ts
interface ImportMetaEnv {
  readonly VITE_API_BASE_URL: string;
  readonly VITE_AUTH_CLIENT_ID: string;
  readonly VITE_ENVIRONMENT: 'development' | 'staging' | 'production';
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
```

```typescript
// src/config/env.ts — single validated access point
const requireEnv = (key: keyof ImportMetaEnv): string => {
  const value = import.meta.env[key];
  if (!value) throw new Error(`Missing required environment variable: ${key}`);
  return value;
};

export const env = {
  apiBaseUrl: requireEnv('VITE_API_BASE_URL'),
  authClientId: requireEnv('VITE_AUTH_CLIENT_ID'),
  environment: import.meta.env.VITE_ENVIRONMENT,
} as const;
```

**Rule**: All code imports from `@root/config/env` — never directly from `import.meta.env`.

## Component Composition over Configuration

Prefer **small composed components** over large components with many conditional props:

```tsx
// BAD — one mega-component, hard to test each case
<Button variant="primary" size="lg" loading={true} icon={<Spinner />} disabled>

// GOOD — composable primitives
<Button>
  <ButtonIcon><Spinner /></ButtonIcon>
  <ButtonLabel>Saving…</ButtonLabel>
</Button>
```

**Rule**: If a component has more than 8 props, consider splitting it into smaller composable units.

## Derived State — `useMemo` for Selectors in Components

Never compute derived values inline in JSX — they re-run on every render without memoization:

```tsx
// BAD — filters entire list on every render
return <ul>{users.filter(u => u.active).map(u => <UserItem key={u.userId} user={u} />)}</ul>;

// GOOD — only recomputes when `users` changes
const activeUsers = useMemo(
  (): User[] => users.filter((u) => u.active),
  [users]
);
return <ul>{activeUsers.map((u) => <UserItem key={u.userId} user={u} />)}</ul>;
```

**Rule**: Any `.filter()`, `.map()`, `.sort()`, or `.reduce()` called directly in JSX must be moved into a `useMemo`.

## Prop Drilling Limit — 2 Levels Max

If a prop is passed through more than 2 component levels without being used in intermediate components, move it to Redux state, React Context, or a custom hook:

```
App → FeaturePage → Section → Component  ← prop drilling = 3 levels → move to store
App → FeaturePage → Component            ← prop drilling = 2 levels → acceptable
```

## Keys in Lists — Never Use Array Index

Never use array index as a React list key — it breaks reconciliation on reorder/insert/delete:

```tsx
// BAD — breaks animations, focus, and controlled inputs on reorder
{users.map((user, index) => <UserCard key={index} user={user} />)}

// GOOD — stable, unique, entity-based key
{users.map((user) => <UserCard key={user.userId} user={user} />)}
```

**Rule**: List keys must always be stable, unique IDs from the domain model.
