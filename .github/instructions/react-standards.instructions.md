---
description: "React component standards. Use when creating, editing, or reviewing React components. Covers functional components, FC<Props> annotation, hooks, naming, props structure with JSDoc, React.memo, displayName, data-testid override pattern, ViewState discriminated union, exhaustive switch with assertNever, and async event handler pattern."
applyTo: "**/*.{tsx,ts}"
---

# React Component Standards

## Component Structure
- Use **functional components only** — no class components
- Always annotate with `FC<Props>`: `const UserCard: FC<UserCardProps> = React.memo(...)`
- Wrap all components with `React.memo()` when props are stable or primitive
- Always set `ComponentName.displayName = 'ComponentName'` on memoized components
- Export the component as a **named export** (never default export)
- PascalCase for component names and filenames: `UserCard.tsx`, not `user-card.tsx`

## Props
- Define all props in a separate `[Name].types.ts` file as a `[Name]Props` interface
- Never inline prop types directly in the component signature
- Required props first, optional props last in the interface
- Add JSDoc comments on every optional prop — document intent, constraints, and defaults
- Always include `'data-testid'?: string` in every props interface to allow consumers to override the root element's test ID

```typescript
// UserCard.types.ts
export interface UserCardProps {
  /** ID of the user to display. The component fetches its own data via RTK Query. */
  userId: string;
  displayName: string;
  avatarUrl?: string;
  /** Called when the card is selected. Receives the userId. */
  onSelect?: (id: string) => void;
  /** Override the root element's data-testid. Defaults to "user-card". */
  'data-testid'?: string;
}
```

## data-testid
- Every interactive element and meaningful container **must** have a `data-testid`
- Format: `kebab-case`, component-scoped: `data-testid="user-card-avatar"`
- Test IDs must be stable — never derived from dynamic/unpredictable content
- Accept `'data-testid'?: string` as a prop and use it on the root element with a stable default; child elements suffix from the same base:

```typescript
const UserCard: FC<UserCardProps> = React.memo((
  { userId, 'data-testid': testId = 'user-card' }
) => (
  <article data-testid={testId}>
    <span data-testid={`${testId}-name`}>{displayName}</span>
    <button data-testid={`${testId}-select-btn`} onClick={() => onSelect?.(userId)}>
      Select
    </button>
  </article>
));
```

## Hooks Rules
- Custom hooks must be named `useX` (e.g., `useUserData`, `useFilteredList`)
- Typed return values defined in `.types.ts`: `export interface UseUserDataReturn { ... }`
- Use `useAppDispatch` and `useAppSelector` — never raw `useDispatch`/`useSelector`
- Never call hooks conditionally

## Async State — ViewState Pattern
Components that consume RTK Query data **must** derive a single discriminated union `ViewState` via `useMemo` — never expose raw `isLoading`/`isError`/`data` flags directly to JSX.

```typescript
import type { ApiError } from '@store/api.types';

type ViewState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'success'; data: UserProfile }
  | { status: 'error'; error: ApiError | undefined };

const viewState = useMemo((): ViewState => {
  if (isLoading) return { status: 'loading' };
  if (isError)   return { status: 'error', error: error as ApiError | undefined };
  if (data)      return { status: 'success', data: data.data };
  return { status: 'idle' };
}, [isLoading, isError, error, data]);
```

Render with an exhaustive `switch` — never `if/else` chains:

```typescript
import { assertNever } from '@utils/assertNever';

switch (viewState.status) {
  case 'idle':    return <IdleState />;
  case 'loading': return <LoadingSpinner />;
  case 'error':   return <ErrorMessage error={viewState.error} />;
  case 'success': return <UserCard data={viewState.data} />;
  default:        return assertNever(viewState); // compile-time exhaustiveness check
}
```

## Async Event Handlers
- Define async handlers with an explicit `Promise<void>` return type
- At the call site, always `void` the async call to prevent unhandled-promise lint errors

```typescript
// ✅ CORRECT — handler typed, floating promise acknowledged at call site
const handleSave = async (): Promise<void> => {
  await updateProfile({ userId, displayName });
};

<button onClick={(): void => { void handleSave(); }}>Save</button>

// ❌ WRONG — async handler passed directly creates an unhandled promise
<button onClick={handleSave}>Save</button>
```

## Component File Template

```typescript
import React, { type FC } from 'react';
import classNames from 'classnames';

import type { UserCardProps } from './UserCard.types';
import styles from './UserCard.module.scss';

// FC<Props> annotation is mandatory — never leave the component untyped
const UserCard: FC<UserCardProps> = React.memo((
  // Destructure 'data-testid' with a stable default — consumers can override it
  { userId, displayName, onSelect, 'data-testid': testId = 'user-card' }
) => {
  // Async handlers: explicit Promise<void> return type; void at call site
  const handleClick = async (): Promise<void> => {
    await onSelect?.(userId);
  };

  return (
    <article
      className={classNames(styles['user-card'])}
      data-testid={testId}
    >
      <span className={styles['user-card__name']} data-testid={`${testId}-name`}>
        {displayName}
      </span>
      <button
        className={styles['user-card__select-btn']}
        data-testid={`${testId}-select-btn`}
        onClick={(): void => { void handleClick(); }}
      >
        Select
      </button>
    </article>
  );
});

UserCard.displayName = 'UserCard';

export { UserCard };
```

## File Colocation — Every Component Must Have All 4
- `[Name].tsx` — component implementation
- `[Name].types.ts` — Props interface and local types
- `[Name].module.scss` — scoped SCSS styles
- `tests/[Name].test.tsx` — RTL test suite

## Anti-patterns — Never Do These
- No `any` type — ever
- No class components
- No default exports — always named exports
- No inline styles (`style={{ ... }}`)
- No raw `useDispatch`/`useSelector` — always use typed app hooks
- No missing `data-testid` on interactive elements
- No hooks called conditionally
- No untyped component arrow function — always annotate with `FC<Props>`
- No `if/else` chains for discriminated union rendering — use exhaustive `switch` with `assertNever`
- No raw `isLoading + isError + data` triple spread into JSX — always derive a `ViewState` discriminated union
- No async handler passed directly as an event prop — always `void` it at the call site
