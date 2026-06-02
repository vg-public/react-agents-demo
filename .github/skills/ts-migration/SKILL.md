---
name: ts-migration
description: "Migrate JavaScript (.js/.jsx) files to strict TypeScript (.ts/.tsx). Use when converting a single file or a whole directory. Adds explicit types to all params and returns, splits types to .types.ts files, replaces any, adds React.memo and displayName, fixes imports to use path aliases, and enables strict mode in tsconfig.json."
argument-hint: "File path or directory to migrate (e.g., src/components/UserCard/UserCard.jsx or src/)"
---

# TypeScript Migration Skill

## What This Skill Does
Systematically converts JavaScript files to strict TypeScript:
- Renames `.jsx` → `.tsx`, `.js` → `.ts`
- Adds explicit types to all function parameters and return values
- Splits types to `[Name].types.ts` files
- Replaces all `any` with proper types or `unknown`
- Adds `React.memo()` and `displayName` to components
- Fixes relative imports to use configured path aliases
- Enables `"strict": true` in `tsconfig.json` if not already set

---

## Procedure

### Step 1 — Inventory
1. List all `.js` and `.jsx` files in the target path
2. Group by category: utilities → hooks → components → store files
3. Prioritize bottom-up: utilities first (fewest dependencies), then hooks, then components, then store

### Step 2 — Enable Strict Mode
Check `tsconfig.json`. If `"strict": true` is missing, add it along with:
```json
{
  "compilerOptions": {
    "strict": true,
    "noImplicitAny": true,
    "strictNullChecks": true
  }
}
```

### Step 3 — Migrate Utilities (`.js` → `.ts`)
For each utility file:
1. Rename to `.ts`
2. Add explicit types to all exported and internal functions
3. Replace `any` with proper types or `unknown` + type guard
4. Add `import type` for type-only imports
5. Replace long relative paths with configured path aliases

### Step 4 — Migrate Hooks (`.js` → `.ts`)
For each custom hook file:
1. Rename to `.ts`
2. Create `use[Name].types.ts` with `Use[Name]Return` interface
3. Add explicit return type to the hook: `: Use[Name]Return`
4. Type all internal `useState` and `useRef` calls
5. Replace raw `useDispatch`/`useSelector` with `useAppDispatch`/`useAppSelector`
6. Handle floating promises with `await` or `void`

### Step 5 — Migrate Components (`.jsx` → `.tsx`)
For each component file:
1. Rename to `.tsx`
2. Create `[Name].types.ts` with `[Name]Props` interface
3. Type the component as `FC<[Name]Props>` from `react`
4. Add `React.memo()` if not present; set `displayName`
5. Type all event handlers explicitly (`React.MouseEvent<HTMLButtonElement>`, etc.)
6. Rename `.module.css` → `.module.scss` and update the import
7. Verify `data-testid` is present on interactive elements

### Step 6 — Fix Path Aliases
Replace long relative imports with aliases throughout all migrated files:
```typescript
// BEFORE
import { Button } from '../../../components/Button';

// AFTER
import { Button } from '@components/Button';
```

Aliases from `tsconfig.json`:
- `@root/*` → project root
- `@components/*` → `src/components`
- `@store/*` → `src/store`
- `@hooks/*` → `src/hooks`
- `@utils/*` → `src/utils`

### Step 7 — Verify
Check for remaining issues:
- No `.js` or `.jsx` files remain in the migrated path (unless intentionally skipped)
- No `any` remaining in migrated files
- All import aliases resolve correctly
- `tsconfig.json` has `"strict": true`

### Output Report
```
## TypeScript Migration Summary

### Migrated Files
- src/utils/formatDate.js → src/utils/formatDate.ts (2 any replaced)
- src/hooks/useUser.js → src/hooks/useUser.ts + useUser.types.ts
- src/components/UserCard/UserCard.jsx → UserCard.tsx + UserCard.types.ts

### tsconfig.json
strict: true — already set / added

### any Instances Replaced: N
### Path Aliases Fixed: N

### Remaining Issues (if any)
- [file] line N: [description — requires domain knowledge to type]
```
