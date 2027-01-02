# Pay Commercie

![Pay Commercie home page on a desktop and product page on a phone](./images-readme/capa.png)

## About

`Pay Commercie` is a clothing e-commerce project that I created to exercise my abilities and learn new skills. It has a customer store, an employee admin panel and the REST API behind them.

I built the first version in 2024, using `Bun` in the API because I wanted to learn it. I have now rebuilt the project to apply what I have learned since then:

- **API:** moved from Bun to `Node.js`, with a layered architecture, documentation and automated tests.
- **Site:** rewritten with a new interface and automated tests.

The interface was redesigned with `Claude Design`, and the whole front-end was rebuilt with `Claude Code`. In the API, I used `Claude Code` only for some parts.

## Before and After

|                   | First version (2024)          | Current version                           |
| ----------------- | ----------------------------- | ----------------------------------------- |
| API runtime       | Bun                           | Node.js                                   |
| API framework     | None (`Bun.serve`)            | Express 5                                 |
| API architecture  | Routes and controllers        | Clean Architecture                        |
| API documentation | None                          | OpenAPI with Swagger UI                   |
| Database          | MySQL with Knex               | PostgreSQL with Prisma 7                  |
| Site              | Next.js 14, React 18          | Next.js 16 (App Router), React 19         |
| Styling           | Tailwind CSS 3                | Tailwind CSS 4                            |
| Admin panel       | None                          | Products, categories and employees        |
| Tests             | None                          | Jest in the API, Vitest in the site       |

Both versions use TypeScript.

## API

The API follows Clean Architecture, so the business rules do not depend on Express or Prisma:

```text
api/src
├── domain          # entities, errors and the interfaces of repositories and providers
├── application     # use cases, one class per action
├── infrastructure  # Prisma repositories, security, image storage and OpenAPI docs
└── presentation    # routes, controllers, middlewares and Zod validations
```

Main features:

- Products with stock per size, image upload, search, filters and pagination
- Categories, customers, addresses, employees and product reviews
- Login with a short-lived JWT and refresh tokens that are replaced on each use
- Separate permissions for customers and employees

In development, the documentation is available at `http://localhost:3333/api/docs`.

## Site

The site reads data in Server Components and changes it through Server Actions. The session tokens stay in `httpOnly` cookies, out of reach of the browser's JavaScript.

```text
site/src
├── app         # routes
├── containers  # the content of each page
├── components  # UI shared between pages
├── services    # API calls
├── types       # shared types
└── utils       # shared helpers
```

## Screens

The interface is in Brazilian Portuguese.

### Home

Route: `/`

Products are displayed on one shelf per category, with a search bar at the top.

![Home page](./images-readme/inicio.png)

### Category

Route: `/categoria/[id]`

Products of a category, with search, size and price filters, and sorting.

![Category page](./images-readme/categoria.png)

### Product

Route: `/produto/[id]`

Product details, size selection and related products. Logged-in customers can rate the product and leave a comment.

![Product page](./images-readme/produto.png)
![Product reviews and related products](./images-readme/avaliacoes.png)

### Cart

Route: `/carrinho`

The cart is stored in the browser, while names, prices and stock come from the API.

![Cart page](./images-readme/carrinho.png)

### Checkout

Route: `/finalizar-compra`

Customers choose the address, the shipping and the payment method: Pix, credit card or bank slip (boleto). The checkout is a simulation: no order is placed and nothing is charged.

![Checkout page](./images-readme/pagamento.png)
![Result of the simulated purchase](./images-readme/pix.png)

### Login and Profile

Routes: `/login`, `/cadastro` and `/perfil`

Customers can create an account, log in, and manage their personal data and addresses.

![Login page](./images-readme/login.png)
![Profile page](./images-readme/perfil.png)

### Admin Panel

Routes: `/admin/produtos`, `/admin/categorias` and `/admin/funcionarios`

Employees manage products, stock, photos and categories, and register other employees. They have their own login at `/admin/login`.

![Product form in the admin panel](./images-readme/admin-produtos.png)
![Product list with the stock per size](./images-readme/admin-estoque.png)
![Categories in the admin panel](./images-readme/admin-categorias.png)

### Responsive Layout

![Home, product, cart and checkout pages on a phone](./images-readme/celular.png)

### Light and Dark Theme

![Product and cart pages in the light and dark themes](./images-readme/tema-claro-escuro.png)

## How to Run

You need `Node.js` 24.15 or later in the 24.x line, and a `PostgreSQL` database.

### 1. Clone the repository

```bash
git clone https://github.com/LeoSantosp2/e-commercie.git
cd e-commercie
```

### 2. Start the API

```bash
cd api
npm ci
```

Create `api/.env` from [api/.env.example](./api/.env.example) and fill in all the values. Use `3333` as `API_PORT`, `development` as `NODE_ENV` and `http://localhost:3000` as `CORS_ORIGIN`. The `SEED_EMPLOYEE_*` values are the login of the first employee.

```bash
npm run prisma:generate   # generates the Prisma client
npm run migrate:dev       # creates the tables
npm run seed              # creates the first employee
npm run dev
```

### 3. Start the site

In another terminal, from the root of the repository:

```bash
cd site
npm ci
```

Create `site/.env.local` from [site/.env.example](./site/.env.example), with the address of the API:

```env
API_URL=http://localhost:3333
```

```bash
npm run dev
```

The store opens at `http://localhost:3000`. It starts empty: log in at `http://localhost:3000/admin/login` with the first employee to add categories and products.

## Tests

The API is tested with `Jest` and `Supertest`, and the site with `Vitest` and `React Testing Library`. The tests need neither a database nor a running API. In both projects, the coverage command fails below 80%.

Run these inside `api` or `site`:

```bash
npm test
npm run test:coverage
```

## Final Considerations

The first version helped me learn `Bun` and `Tailwind CSS`. Rebuilding it let me put into practice what I have learned since then about architecture, documentation and automated tests.
