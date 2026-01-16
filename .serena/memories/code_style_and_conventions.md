# Code Style and Conventions

## TypeScript Rules

### Type Definitions

- **Always use `type` instead of `interface`**
- **Always use `function` keyword** to define functions, not arrow functions (arrow functions OK for inline callbacks)
- **No non-null assertions (`!.`)** - refactor to use proper type-safe patterns
- **No `any` type** - define proper types, use `unknown` and narrow if types can't be defined
- **Strict mode enabled** in all TypeScript configs
- Use `import type` for type-only imports

```typescript
// Good
type User = {
    id: string;
    name: string;
};

function getUser(id: string): User | null {
    // ...
}

// Bad
interface User { ... }  // Use type instead
const getUser = (id: string) => { ... }  // Use function keyword
```

## Error Handling

**Use the `tryCatch` utility** instead of try-catch blocks:

```typescript
// Async operations
const { data: user, error } = await tryCatch(getUser(id));

// Sync operations
const { data: config, error } = tryCatchSync(() => JSON.parse(jsonString));
```

The `tryCatch` utility should exist in `lib/try-catch.ts`.

## Prettier Configuration

```json
{
    "printWidth": 80,
    "tabWidth": 4,
    "semi": true,
    "singleQuote": false,
    "trailingComma": "es5",
    "bracketSpacing": true,
    "arrowParens": "always"
}
```

- Uses 4 spaces for indentation
- Double quotes for strings
- Semicolons required
- Tailwind CSS class sorting enabled

## ESLint Configuration

- Extends TypeScript ESLint recommended rules
- Turbo plugin for monorepo env vars
- Prettier integration (no conflicting rules)
- Max warnings: 0 (all warnings treated as errors in CI)

## File Size Limits

Keep files small. Refactor when exceeding:

| File Type        | Max LOC |
| ---------------- | ------- |
| React Components | 150-200 |
| Custom Hooks     | 80-100  |
| API Routes       | 80-100  |
| Services         | 200-250 |
| Utilities        | 100-150 |
| Types            | 150-200 |

## Naming Conventions

- **Variables/Functions**: camelCase
- **Types/Classes**: PascalCase
- **Constants**: SCREAMING_SNAKE_CASE for true constants
- **Files**: kebab-case for most files, PascalCase for React components
- **Boolean variables**: Use `is`, `has`, `can`, `should` prefixes

## React Specific

- Avoid `useEffect` for state derivation - compute during render or use `useMemo`
- Use `key` prop to reset component state, not `useEffect`
- Initialize state in `useState()`, not in `useEffect`
- Only use `useMemo`/`useCallback` for expensive computations or memoized children

## Database (Drizzle)

- Use Drizzle query builder functions for type safety, not raw SQL
- **Never run `db:push`, `db:migrate`, or `db:generate` without explicit permission**

## Git Commit Convention

```
feat: add user authentication
fix: resolve payment timeout issue
refactor: extract validation logic
chore: update dependencies
docs: add API documentation
```

## Code Quality Principles

- Follow DRY principle - extract repeated logic into reusable functions
- Keep functions small - one function = one job
- No comments unless logic is genuinely complex - explain WHY, not WHAT
- No emoji in logs or code
- Prefer early returns over nested conditionals
- No magic numbers or strings - use named constants
- Use `const` over `let` unless reassignment needed
- Prefer `async/await` over `.then()` chains
- No nested ternaries - use object lookups or early returns
- Prefer named exports over default exports
- No unused variables or imports
- Use destructuring where it improves readability

## Date/Time Handling

- Store all dates as UTC in database
- Use ISO strings for API transport
- Convert to local timezone only in UI
- Use date-fns for date manipulation (not native Date methods)

## Null vs Undefined Convention

- Use `null` for intentional absence (explicitly set to "nothing")
- Use `undefined` for optional/not set values
