---
description: "TypeScript coding standards. Use when writing or reviewing TypeScript/TSX code. Covers no-any rule, explicit return types, .types.ts colocation, path aliases, import ordering, and floating promise handling."
applyTo: "**/*.{ts,tsx}"
---

# TypeScript Standards

## Core Rules — Non-Negotiable

### No `any`
- **NEVER** use `any` — use `unknown` + type guards, proper generics, or `as const`
- If tempted to use `any`, define the actual interface instead
- ESLint rule `@typescript-eslint/no-explicit-any` is enforced

### Explicit Return Types
- All functions must declare explicit return types
- Async functions must return `Promise<T>` (never bare `Promise`)
- Event handlers: `(): void` or `(): Promise<void>`
- React components: typed as `FC<Props>` from `react`

```typescript
// GOOD
const fetchUser = async (id: string): Promise<User> => { /* ... */ };
const handleSubmit = async (event: React.FormEvent<HTMLFormElement>): Promise<void> => { /* ... */ };

// BAD — missing types
const fetchUser = async (id) => { /* ... */ };
const handleSubmit = (event) => { /* ... */ };
```

### Type Colocation
- Co-locate types in a sibling `.types.ts` file — not inline in the implementation file
- Export all types explicitly (never `export *`)

```
UserCard.tsx          — component
UserCard.types.ts     — UserCardProps, local enums/interfaces
UserCard.module.scss  — styles
tests/
  UserCard.test.tsx   — tests
```

## Import Order (strictly enforced)

```typescript
// 1. React
import React, { useState, useCallback } from 'react';
import type { FC } from 'react';

// 2. External packages
import classNames from 'classnames';

// 3. @spglobal packages (if applicable)
import { SomeUtil } from '@spglobal/utils';

// 4. Internal aliases
import { Button } from '@components/Button';
import { useAppSelector } from '@store/hooks';

// 5. Relative parent
import { formatDate } from '../utils/date';

// 6. Relative sibling
import { helperFn } from './helpers';

// 7. Type imports (always last before styles)
import type { UserCardProps } from './UserCard.types';

// 8. Styles (always last)
import styles from './UserCard.module.scss';
```

## Path Aliases — Always Use, Never Skip
Always use configured path aliases — never long relative paths:

```typescript
// GOOD
import { UserCard } from '@components/UserCard';
import { store } from '@store/store';
import { useUserData } from '@hooks/useUserData';

// BAD
import { UserCard } from '../../../components/UserCard';
```

Aliases defined in `tsconfig.json`:
- `@root/*` → project root
- `@components/*` → `src/components`
- `@store/*` → `src/store`
- `@hooks/*` → `src/hooks`
- `@utils/*` → `src/utils`

## Floating Promises
- Every `async` call must be `await`ed or have `.catch()` attached
- Never ignore returned promises silently
- Mark fire-and-forget explicitly with `void`

```typescript
// GOOD
void fetchData().catch(console.error);
useEffect(() => { void loadUser(id); }, [id]);
const handleClick = async (): Promise<void> => { await save(); };

// BAD
fetchData();
useEffect(() => { loadUser(id); }, [id]);
```

## Enums
- Use `const enum` for compile-time inlining, or string enums for serializable values
- Never use numeric enums without explicit values

```typescript
// GOOD
export const enum Method {
  GET = 'GET',
  POST = 'POST',
  PUT = 'PUT',
  DELETE = 'DELETE',
  PATCH = 'PATCH',
}
```

## Generic Constraints
- Always constrain generics when the shape is known: `<T extends Record<string, unknown>>`
- Avoid unconstrained `<T>` — it is too close to `any`

## Strict Mode
`tsconfig.json` must have `"strict": true` which enables:
- `strictNullChecks`
- `noImplicitAny`
- `strictFunctionTypes`
- `noImplicitThis`

---

## Discriminated Unions for Async State

Never use multiple booleans to represent async operation states. Use a discriminated union:

```typescript
// BAD — 4 booleans create 16 possible states, most invalid
isLoading: boolean;
isError: boolean;
isSuccess: boolean;
data: User | null;

// GOOD — exhaustive, mutually exclusive, type-safe
type AsyncState<T> =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'success'; data: T }
  | { status: 'error'; error: ApiError };
```

Use in components with exhaustive switch — TypeScript will catch unhandled cases:

```typescript
switch (state.status) {
  case 'idle':    return <IdleView />;
  case 'loading': return <Spinner />;
  case 'success': return <UserCard user={state.data} />;
  case 'error':   return <ErrorMessage error={state.error} />;
  default:        return assertNever(state);
}
```

## Exhaustive Switch with `assertNever`

Define `assertNever` in `src/utils/assertNever.ts` and use in every `default` case of a discriminated union switch:

```typescript
// src/utils/assertNever.ts
export const assertNever = (value: never): never => {
  throw new Error(`Unhandled discriminated union case: ${JSON.stringify(value)}`);
};
```

This turns missing `case` branches into **compile-time TypeScript errors** — not silent runtime bugs.

## Branded / Nominal Types for IDs

Prevent mismatching IDs of different entity types at compile time:

```typescript
// src/types/branded.types.ts
type Brand<T, B extends string> = T & { readonly __brand: B };

export type UserId = Brand<string, 'UserId'>;
export type ProductId = Brand<string, 'ProductId'>;
export type OrderId = Brand<string, 'OrderId'>;

// Usage — compiler catches accidental swaps
const fetchUser = (id: UserId): Promise<User> => { /* ... */ };
fetchUser('abc-123' as UserId);          // GOOD — explicit cast at entry point
fetchUser(productId);                    // ERROR — Type 'ProductId' is not 'UserId'
```

Apply to all entity ID fields in domain model interfaces.

## `as const` for Static Lookup Maps

Use `as const` on static lookup objects — never plain `{ [key: string]: string }`:

```typescript
// GOOD — values are narrowed literal types; key union is derived
const STATUS_LABELS = {
  active:   'Active',
  inactive: 'Inactive',
  pending:  'Pending Review',
} as const;

type StatusKey = keyof typeof STATUS_LABELS;           // 'active' | 'inactive' | 'pending'
type StatusLabel = typeof STATUS_LABELS[StatusKey];    // 'Active' | 'Inactive' | 'Pending Review'

// BAD — loses all type narrowing
const STATUS_LABELS: Record<string, string> = { /* ... */ };
```

## No Index Signatures

Index signatures (`[key: string]: T`) defeat the purpose of strict TypeScript — use explicit interfaces or `Map<K, V>` instead:

```typescript
// BAD — accepts any string key, hides typos
interface Config { [key: string]: string }

// GOOD — explicit, exhaustive keys
interface Config {
  apiUrl: string;
  timeout: number;
  clientId: string;
}

// GOOD — when keys are truly dynamic at runtime
const cache = new Map<UserId, User>();
```
