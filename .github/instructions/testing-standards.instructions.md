---
description: "Testing standards for Jest and React Testing Library. Use when writing, reviewing, or generating test files. Covers renderWithProvider, renderHook+act, typed mocks, coverage targets, RTL query priority, and test file structure."
applyTo: "**/*.{test,spec}.{tsx,ts}"
---

# Testing Standards — Jest + React Testing Library

## File Structure
- Tests live in a `tests/` folder **adjacent to the source file** — never co-located inline
- Component tests: `tests/[Name].test.tsx`
- Hook tests: `tests/[Name].test.ts`
- Utility/slice tests: `tests/[Name].test.ts`

```
src/components/UserCard/
  UserCard.tsx
  UserCard.types.ts
  UserCard.module.scss
  tests/
    UserCard.test.tsx       ← correct location
```

## `renderWithProvider` — Required for All Component Tests
Every component test must use the `renderWithProvider` wrapper to provide the Redux store context:

```typescript
import { renderWithProvider } from '@utils/test-utils';

it('renders user name', () => {
  const { getByTestId } = renderWithProvider(<UserCard userId="1" displayName="Alice" />);
  expect(getByTestId('user-card-name')).toHaveTextContent('Alice');
});
```

## `renderHook + act` — Required for All Hook Tests

```typescript
import { renderHook, act } from '@testing-library/react';
import { useCounter } from '../useCounter';

it('increments count', () => {
  const { result } = renderHook(() => useCounter());
  act(() => { result.current.increment(); });
  expect(result.current.count).toBe(1);
});
```

## Typed `jest.mock()` — Required for RTK Query Hooks
Always type mocked RTK Query hooks explicitly — never use `any` in mocks:

```typescript
jest.mock('@store/userApiSlice', () => ({
  useGetUserQuery: jest.fn(),
}));

const mockUseGetUser = jest.mocked(useGetUserQuery);
mockUseGetUser.mockReturnValue({
  data: { id: '1', name: 'Alice' },
  isLoading: false,
  isError: false,
  error: undefined,
} as ReturnType<typeof useGetUserQuery>);
```

## RTL Query Priority (highest to lowest)
Use the highest applicable query — never default to `getByTestId` unless no semantic query works:
1. `getByRole` — preferred; checks accessibility
2. `getByLabelText` — form inputs with labels
3. `getByPlaceholderText`
4. `getByText`
5. `getByDisplayValue`
6. `getByTestId` — last resort only

## Coverage Targets

| Scope | Minimum |
|---|---|
| General components | ≥ 80% |
| Redux slices / reducers | ≥ 90% |
| RTK Query endpoints | ≥ 90% |
| Custom hooks | ≥ 90% |
| Utility functions | ≥ 90% |

## Test Structure — AAA Pattern

```typescript
describe('UserCard', () => {
  describe('rendering', () => {
    it('displays the user display name', () => {
      // Arrange
      const props = { userId: '1', displayName: 'Alice' };

      // Act
      const { getByTestId } = renderWithProvider(<UserCard {...props} />);

      // Assert
      expect(getByTestId('user-card-name')).toHaveTextContent('Alice');
    });
  });

  describe('interactions', () => {
    it('calls onSelect with userId when clicked', async () => {
      const onSelect = jest.fn();
      const { getByTestId } = renderWithProvider(
        <UserCard userId="1" displayName="Alice" onSelect={onSelect} />
      );
      await userEvent.click(getByTestId('user-card'));
      expect(onSelect).toHaveBeenCalledWith('1');
    });
  });
});
```

## Anti-patterns — Never Do These
- Never use `getByTestId` as first-choice query — prefer role/label queries
- Never snapshot test large component trees — use targeted assertions
- Never mock the entire Redux store — use real reducers with `renderWithProvider`
- Never use `fireEvent` — always use `@testing-library/user-event`
- Never test implementation details — test observable user behavior
- Never put `any` in mock types — use `ReturnType<typeof hook>` or explicit interfaces
