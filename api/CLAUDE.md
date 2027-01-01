# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

E-commerce REST API: Express 5, TypeScript, Prisma 7 (PostgreSQL), Zod 4, Jest. It lives in `api/` of a monorepo whose front-end is in `../site`. The root `../README.md` is outdated about the back-end (it mentions Bun and MySQL); trust the code here.

## Commands

```bash
npm run dev               # nodemon + tsx
npm run build             # tsc && tsc-alias (rewrites "@/..." in dist/)
npm start                 # runs dist/server.js

npm test
npm run test:coverage     # fails below 80% global coverage
npx jest tests/application/use-case/category/delete.useCase.test.ts   # one file
npx jest <path> -t "should throw NotFoundError"                       # one test

npx tsc --noEmit          # type check (src/ only)
npx eslint .              # lint + Prettier; there is no npm script for either

npm run prisma:generate   # generates src/generated/prisma (gitignored)
npm run migrate:dev       # create/apply migrations in development
npm run migrate:prod      # prisma migrate deploy
npm run seed              # creates the first employee from SEED_EMPLOYEE_*
```

- On a fresh clone, run `prisma:generate` before building or type checking. Run it again after changing `schema.prisma`.
- Jest transpiles with SWC and `tsconfig.json` only includes `src/`, so **passing tests do not imply type safety**, and test files are never type checked. Run `npx tsc --noEmit` too.
- Environment variables are validated on startup by `src/infrastructure/config/env.ts`; the process throws if any is invalid. When adding one, also update `.env.example` and `tests/setup/env.ts`. Read variables through `env`, not `process.env`.
- The seed is the only way to get the first employee: creating employees through the API requires an authenticated employee.

## Architecture

Clean Architecture; `@/` maps to `src/`.

- `domain/`: entity types and repository/storage interfaces together in `entities/*.entity.ts`, provider interfaces (`providers/`), and `AppError` subclasses (`errors/app.error.ts`).
- `application/use-case/<resource>/<action>.useCase.ts`: one class per action with an `execute` method. Business rules live here. Use cases depend only on `domain/`.
- `infrastructure/`: Prisma repositories, bcrypt/JWT/crypto providers, disk storage, config, seed, OpenAPI docs.
- `presentation/`: routers, controllers, middlewares, Zod validations.

Request flow: router → middlewares (rate limit, auth, `validateBody`) → controller → use case → repository. Any error reaches `errorHandler`; Express 5 forwards rejected promises, so controllers have no `try/catch`.

**Routers are the composition root.** There is no DI container: each `*.router.ts` instantiates its repositories, providers, use cases and controller, and wires them by constructor.

### Adding a resource or endpoint

1. Interface and types in `domain/entities`, then use case, Prisma repository, Zod schema, controller and router.
2. Register new routers in `src/app.ts`.
3. Document the route in `infrastructure/docs/paths/<resource>.docs.ts`; new files must be imported in `openapi.document.ts`. Nothing keeps docs in sync with routes automatically. Swagger UI is at `/api/docs`, only when `NODE_ENV=development`.
4. Add tests, and extend `tests/helpers/mocks.ts`, `fixtures.ts` and, for new models or Prisma methods, `prisma.mock.ts`.

In docs files, customize validation schemas with Zod's native `.meta()`, not `.openapi()`: they are created before `extendZodWithOpenApi` runs. Schemas declared in the docs files themselves can use `.openapi()`.

## Domain rules and gotchas

**Users and roles**
- `Customer` and `Employee` are profiles of `User` that use `userId` as primary key, so the customer/employee `id` in the API is the user id. `flattenUser` in `prisma.selects.ts` does this mapping.
- One user can hold both profiles. Deleting a profile deletes the `User` only if the other profile does not exist.
- The JWT carries only `sub`. Roles are looked up in the database on each request by `ensureCustomer`/`ensureEmployee`.
- `employeeOnly` protects catalog writes (catalog reads are public). `ensureOwner(param)` limits a route to the user's own id, and employees do not bypass it. Middlewares other than `ensureAuthenticated` rely on `req.user`, so it must come first.
- `GET /users/customers` and `GET /users/employees` are unauthenticated and blocked only in production by `ensureNonProduction`.

**Refresh tokens** are stored only as SHA-256 hashes and rotated on use. Reusing a revoked token, or losing a concurrent rotation, revokes all of the user's sessions. Keep this behavior when touching auth.

**Images**
- Multer writes files to `uploads/` before the use case runs, so failures must clean them up through `ImageStorage.delete` (see `image/create.useCase.ts`). Database cascades do not remove files, so product deletion does it explicitly.
- Each product with images has exactly one primary image and sequential positions. Repository mutations that affect this lock the product row (`lockProduct`, `FOR UPDATE`) inside a transaction.

**Reviews**
- One review per customer per product. Only the author edits it; the author or any employee deletes it. This is checked in the use cases, not by `ensureOwner`.
- Reviews are public: expose only the author's name, never the e-mail (so do not use `flattenUser`).
- A product's `averageRating` and `reviewCount` are computed on read, not stored.

**Data**
- `price` is an integer; test fixtures treat it as cents (`499990`).
- `PUT` replaces the resource: omitted optional fields are set to `null`.
- `GET /products` requires integer `skip` and `limit` query params (400 otherwise) and returns `{ data, total }`. `GET /products/:productId/reviews` does the same, and also rejects `skip` below 0 and `limit` below 1. Other lists return plain arrays.
- `exactOptionalPropertyTypes` is on: convert optional values with `?? null` before passing them to Prisma instead of passing `undefined`.

## Conventions

- Code identifiers and test descriptions (`should ...`) are in English. Comments, API messages, validation messages and OpenAPI text are in **Brazilian Portuguese**.
- Throw `AppError` subclasses for expected failures; never build error responses in controllers. Error shape: `{ status: 'error', message, details? }`.
- Controllers use arrow-function properties named after the verb (`GET` for lists, `SHOW` for one item, `POST`, `PUT`, `DELETE`; `LOGIN`, `REFRESH`, `LOGOUT` in auth).
- `POST` creation returns 201 with `{ status: 'success', message }`, not the created entity. Exception: `POST /products` also returns the product `id`, which the front-end needs to upload images. `PUT` and `DELETE` return 204.
- Prisma models are PascalCase/camelCase, mapped to snake_case tables and columns with `@@map`/`@map`.
- Commits follow Conventional Commits in English with a scope: `feat(api): ...`, `test(api): ...`.

## Tests

`tests/` mirrors `src/`. Tests never touch a database: `tests/setup/env.ts` points `DATABASE_URL` to an invalid port on purpose so an unmocked query fails.

- Use cases: `make*Repository()` and provider mocks from `helpers/mocks.ts`, entities from `helpers/fixtures.ts`.
- Repositories: mock `@/infrastructure/config/prisma` with `prismaMockModule()`; call `mockTransactions` in `beforeEach` when `$transaction` is used.
- Routers: supertest with `makeRouterApp(router)`, `jest.mock` on the repository modules, `bearer(userId)` for a real signed token. Use `rateLimitMockModule()` on rate-limited routes (login, customer and employee creation allow 5 requests per 20 minutes).
- `resetMocks` is enabled, so implementations set at module level are wiped before each test. Set them in `beforeEach` or in the test.
