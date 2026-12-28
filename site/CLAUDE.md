# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Front-end of a clothing e-commerce: the customer store and the employee admin panel in a single app. Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4. It lives in `site/` of a monorepo whose REST API is in `../api` (see `../api/CLAUDE.md`).

**Status: early stage.** The front-end is being rewritten from scratch and only has the store home, category, product and cart pages. Items marked _(planned)_ are decisions already made but not implemented yet; remove the mark when they are. The root `../README.md` describes the old version of the project; do not rely on it.

## Commands

```bash
npm run dev         # http://localhost:3000
npm run build
npm start           # serves the production build
npm run lint        # ESLint + Prettier; append "-- --fix" to autofix
npx tsc --noEmit    # type check; there is no npm script for it
```

Tests will use **Vitest** _(planned)_; it is not installed yet. Do not add Jest, even though the API uses it.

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
- Commits follow Conventional Commits with a scope: `feat(site): ...`.

## API integration

Data is fetched on the server: reads in Server Components, mutations in Server Actions. The browser does not call the API directly. The cart page reads through a Server Action, since only the browser knows the cart.

**Contract**
- Routes are under `/api`; the default port is 3333. In development, Swagger UI is at `/api/docs` and the OpenAPI document at `/api/docs.json`.
- Errors have the shape `{ status: 'error', message, details? }`, with `message` in Portuguese.
- Creation returns a success message, not the created entity. `PUT` and `DELETE` return 204 with no body.
- `GET /products` requires `skip` and `limit` and returns `{ data, total }`, newest first; there is no sorting parameter. Optional filters, combinable: `categoryId`, `size` (only with stock available), `minPrice` and `maxPrice` (cents, both inclusive) and `name` (part of the name, case-insensitive but accent-sensitive). Other lists return plain arrays.
- `price` is an integer in cents. Stock is per size: `P`, `M`, `G`, `GG`.
- Products do not include images: fetch `/products/:productId/images`. Files are served at `/uploads/{storageKey}`, outside `/api`.

**Authentication** _(planned)_
- Login returns `accessToken` and `refreshToken` in the body. Store both in `httpOnly` cookies set by Next.js; never expose them to client code.
- Refresh tokens are single use. Reusing one revokes all of the user's sessions, so avoid concurrent refreshes and always save the new pair.
- Server Components cannot write cookies while rendering, so never refresh tokens there.
- The login response and the JWT do not include the user's role. A user can be a customer, an employee, or both.
- The API enforces permissions. Hiding admin UI is not access control, and Server Actions must handle 401 and 403.

**Known gaps in the API.** Do not invent endpoints; ask before working around these:
- There are no cart, order, wishlist, coupon or review endpoints. The cart is kept in the browser: `src/utils/cart.ts` stores only product id, size and quantity in `localStorage`; read name, price and stock from the API.
- Login and sign-up are limited to 5 requests per 20 minutes per IP. Since requests come from the Next.js server, all users would share that limit.
