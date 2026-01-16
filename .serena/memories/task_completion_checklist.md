# Task Completion Checklist

After completing any coding task, perform the following checks:

## 1. Type Checking

Check for TypeScript errors in changed files:

```bash
pnpm check-types
```

For small changes, prefer using IDE TypeScript integration to check errors.

## 2. Linting

Run ESLint on the entire project:

```bash
pnpm lint
```

Or lint specific apps:

```bash
pnpm lint:api   # Lint API only
pnpm lint:web   # Lint Web only
```

## 3. Formatting

Husky pre-commit hooks will automatically format code with Prettier. However, you can manually check:

```bash
pnpm format:check   # Check for formatting issues
pnpm format         # Auto-fix formatting
```

## 4. Code Review Checklist

Before considering a task complete, verify:

### TypeScript

- [ ] No `any` types used
- [ ] No non-null assertions (`!.`)
- [ ] Used `type` instead of `interface`
- [ ] Used `function` keyword for function definitions
- [ ] Type-only imports use `import type`

### Error Handling

- [ ] Used `tryCatch` utility instead of try-catch blocks
- [ ] Errors are properly handled, not silently swallowed

### Code Quality

- [ ] No duplicated code (DRY principle followed)
- [ ] Functions are small and focused (single responsibility)
- [ ] No magic numbers or strings (use named constants)
- [ ] No unnecessary comments (code should be self-explanatory)
- [ ] No emoji in code or logs
- [ ] Early returns used instead of nested conditionals
- [ ] No unused variables or imports

### React (if applicable)

- [ ] No `useEffect` for state derivation
- [ ] State initialized in `useState()`, not in `useEffect`
- [ ] `useMemo`/`useCallback` only used when necessary

### Database (if applicable)

- [ ] Used Drizzle query builder, not raw SQL
- [ ] Did NOT run migrations without permission

## 5. Run Code Review

After completing the task, run the `/code-review` command to get feedback on the changes.

## Quick Verification Command

Run all checks at once:

```bash
pnpm lint && pnpm check-types && pnpm format:check
```

## Before Committing

1. Stage your changes: `git add .`
2. Commit with conventional commit message:
    - `feat:` for new features
    - `fix:` for bug fixes
    - `refactor:` for code refactoring
    - `chore:` for maintenance tasks
    - `docs:` for documentation

3. Husky will automatically run Prettier on staged files
