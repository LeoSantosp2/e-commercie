# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Front-end of a clothing e-commerce: the customer store and the employee admin panel in a single app. Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4. It lives in `site/` of a monorepo whose REST API is in `../api` (see `../api/CLAUDE.md`).

**Status: early stage.** The front-end is being rewritten from scratch and only has the store home, category, product, cart, checkout, profile, sign-up, login and password recovery pages (the last ones, under `/esqueci-minha-senha`, are navigation only: nothing is validated or sent), plus the employee login and the admin categories, products and employee registration pages. Items marked _(planned)_ are decisions already made but not implemented yet; remove the mark when they are. The root `../README.md` describes the old version of the project; do not rely on it.

## Commands

```bash
npm run dev         # http://localhost:3000
npm run build
npm start           # serves the production build
npm run lint        # ESLint + Prettier; append "-- --fix" to autofix
npx tsc --noEmit    # type check, including tests; there is no npm script for it

npm test                     # runs the tests once
npm run test:watch
npm run test:coverage        # fails below 80%, measured over all of src/
npx vitest run <file>        # a single test file
```

Tests use **Vitest** with React Testing Library. Do not add Jest, even though the API uses it. `tests/` mirrors `src/`, with shared mocks and factories in `tests/helpers/`. Tests run in jsdom by default; server-only code uses `// @vitest-environment node`. A `fetch` that was not mocked throws, so tests never reach the real API. Vitest does not render `async` Server Components: call the function and render its result.

## Structure

`@/` maps to `src/`.

- `app/`: routes only. A `page.tsx` reads params, sets metadata and renders a container.
- `containers/<page>/`: the content of each page.
- `components/<name>/`: UI shared between pages.
- `services/`: API calls. Pages and components do not call `fetch` directly.
- `types/`: shared types.
- `utils/`: shared helpers.

The previous front-end was removed in commit `0267570`. It can be consulted with `git show 0267570^:site/<path>`, but its code does not follow the rules below.

## Conventions

- Code, file names and commits are in English. Code comments (including JSDoc) and text shown to users are in **Brazilian Portuguese**.
- URLs are in Portuguese: `/carrinho`, `/produto/[id]`.
- Use Server Components by default. Add `'use client'` only for interactivity or browser APIs, on the smallest component possible.
- Tailwind 4 is configured in CSS (`@theme` in `src/app/globals.css`). There is no `tailwind.config.js`; do not create one.
- Success messages use `toast.success` from `react-toastify`. The only container is `components/toaster`, in the root layout; its colors come from the theme tokens, in `globals.css`, so do not set the `theme` prop. Errors and validation stay inline, next to what caused them, and so do messages with an action, such as "Desfazer".
- Commits follow Conventional Commits with a scope: `feat(site): ...`.

## API integration

Data is fetched on the server: reads in Server Components, mutations in Server Actions. The browser does not call the API directly. The cart page reads through a Server Action, since only the browser knows the cart.

**Contract**
- Routes are under `/api`; the default port is 3333. In development, Swagger UI is at `/api/docs` and the OpenAPI document at `/api/docs.json`.
- Errors have the shape `{ status: 'error', message, details? }`, with `message` in Portuguese.
- Creation returns a success message, not the created entity; `POST /products` also returns the new `id`. `PUT` and `DELETE` return 204 with no body.
- `GET /products` requires `skip` and `limit` and returns `{ data, total }`, newest first; there is no sorting parameter. Optional filters, combinable: `categoryId`, `size` (only with stock available), `minPrice` and `maxPrice` (cents, both inclusive) and `name` (part of the name, case- and accent-insensitive). The API answers 400 to a `name` with only combining accents or with a null character; `listProducts` returns an empty list for these without calling it. Other lists return plain arrays.
- Categories: the API documents no check for repeated names (the site does it), does not return product counts (`countProducts` reads `total`) and refuses to delete a category with products with a plain 400.
- `price` is an integer in cents. Stock is per size: `P`, `M`, `G`, `GG`.
- Products do not include images: fetch `/products/:productId/images`. Files are served at `/uploads/{storageKey}`, outside `/api`. `POST` to the same route takes 1 to 10 files in the multipart field `images` (JPEG, PNG or WebP, up to 5 MB each), adds them to the end and makes the first one of the product the main image. The site sends one file per Server Action call, so a retry sends only what is missing; `bodySizeLimit` in `next.config.js` allows for one file, not for several.
- Reviews: `GET /products/:productId/reviews` is public, requires `skip` and `limit` and returns `{ data, total }`, newest first, with a nullable `comment`. Each customer reviews a product once (`POST` to the same route, 409 on the second); only the author changes it (`PUT /reviews/:id`, which erases a comment not sent), and the author or any employee deletes it. The API has no count or filter by rating, nor a way to find the user's own review, so `listAllReviews` loads all of them and the page derives the rest, including the average. The comment is optional and goes up to 1000 characters in the API; the site requires it and accepts up to 500. `toReviewItems` removes the author's id and full name before the reviews reach the browser.
- Customers: `PUT /users/customers/{id}` erases the optional fields not sent, and the email and password cannot be changed. The customer comes with the addresses, so there is no separate read. A deleted address cannot be restored: "Desfazer" creates it again, with a new id and at the end of the list.

**Authentication**
- Login returns `accessToken` (15 minutes) and `refreshToken` (7 days) in the body. `saveSession` in `src/utils/session.ts` stores both in `httpOnly` cookies; never expose them to client code.
- `src/proxy.ts` renews the session before each page and redirects logged-in users away from `/login` and `/cadastro`, to the login destination or the home. It does not protect pages: each one does that itself.
- The access token cookie expires one minute before the token. A missing cookie is what triggers a refresh; there is no JWT decoding.
- `hasSession` tells whether there is a user (refresh token cookie present). The header uses it, including on the 404 page, which makes every route dynamic.
- Refresh tokens are single use. Reusing one revokes all of the user's sessions, so never call `refreshTokens` directly: `renewSession` in `src/utils/session-renewal.ts` shares one call between concurrent requests and remembers every token of a session for 7 days, so a browser that comes back with an already exchanged token gets the current pair. This lives in memory (up to 100,000 tokens): it does not work across several server instances or survive a restart. A forgotten token goes to the API, which revokes the sessions if it was already used.
- The user id is the `sub` of the access token, read without verification by `loadUser` (`src/utils/user-access.ts`), since the API validates it. `/perfil` and its Server Actions call `requireUser` first: it sends visitors to `/login` and throws if the session could not be renewed. After the login, the user goes to the home, or to the page in `?destino=`, which `/cadastro` also keeps. Only the pages listed in `src/utils/login-destination.ts` are accepted (today, the checkout and `/produto/<uuid>`): pass one to `requireUser` or `loadCustomer`, and never navigate to an unchecked value. When the API rejects a session whose cookies still exist, `loadCustomer` adds `sessao=recusada`, so the proxy opens the login instead of looping. `requireUser` does not confirm the role: `findCustomer` returns `null` for a user who is not a customer.
- Server Components cannot write cookies while rendering, so never refresh tokens there.
- The login response and the JWT do not include the user's role. A user can be a customer, an employee, or both. `findEmployee` in `src/services/employees.ts` is the only way to know: the API answers 404 when the user is not an employee. Do not use the `GET /users/employees` list, which does not exist in production.
- Every admin page and Server Action must call `requireEmployee` (`src/utils/employee-access.ts`) first; a layout check is not enough, since layouts do not re-render on every navigation. It sends visitors and customers to `/admin/login`. If the API cannot confirm, it throws, and `src/app/admin/error.tsx` offers a retry.
- In a Server Action, `requireEmployee` still redirects to the login, but turn an API failure into a result, so the form keeps what was typed. See `runAsEmployee` in `src/containers/admin-categories/actions.ts`. After a change, `revalidatePath('/', 'layout')` also drops the store pages kept by the browser; do not call it after an API failure.
- The employee login only saves the session after confirming the role; otherwise it revokes the new tokens and keeps the previous session.
- The API enforces permissions. Hiding admin UI is not access control, and Server Actions must handle 401 and 403.

**Known gaps in the API.** Do not invent endpoints; ask before working around these:
- There are no cart, order, wishlist or coupon endpoints. The cart is kept in the browser: `src/utils/cart.ts` stores only product id, size and quantity in `localStorage`; read name, price and stock from the API.
- There are no order, payment or shipping endpoints. The checkout (`/finalizar-compra`, customers only) is a simulation and says so: shipping prices and the Pix and boleto codes are examples from the design, no order is placed and the cart is kept. Card data stays in component state: never send or store it. Only a new address is real, saved to the customer.
- There is no password recovery endpoint: no way to request a link or to change a forgotten password.
- Login and sign-up are limited to 5 requests per 20 minutes per IP. Since requests come from the Next.js server, all users would share that limit.
