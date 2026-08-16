# Task Manager API

A RESTful API for managing personal tasks, built as a technical assessment project. It features JWT-based authentication, full CRUD operations, filtering, search, sorting and pagination — designed with the same care you'd bring to a production service: clear module boundaries, centralized error handling, input validation, and automated tests.

## Table of Contents

- [Tech Stack](#tech-stack)
- [Why This Stack](#why-this-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
  - [Option A: Docker (recommended)](#option-a-docker-recommended)
  - [Option B: Local setup](#option-b-local-setup)
- [Environment Variables](#environment-variables)
- [API Documentation](#api-documentation)
  - [Auth](#auth-endpoints)
  - [Tasks](#task-endpoints)
- [Filtering, Sorting & Pagination](#filtering-sorting--pagination)
- [Running Tests](#running-tests)
- [Design Decisions & Trade-offs](#design-decisions--trade-offs)
- [Possible Improvements](#possible-improvements)

## Tech Stack

| Layer          | Technology                          |
|----------------|--------------------------------------|
| Runtime        | Node.js 22                           |
| Language       | TypeScript                           |
| Web framework  | Express                              |
| Database       | PostgreSQL                           |
| ORM            | Prisma                               |
| Auth           | JWT (access + refresh tokens), bcrypt|
| Validation     | Zod                                  |
| Testing        | Jest + Supertest                     |
| Containerization | Docker & Docker Compose            |

## Why This Stack

- **Express over a heavier framework (e.g. NestJS):** keeps the architecture transparent. Every layer (routes → controllers → services) is explicit rather than hidden behind decorators and dependency injection, which makes the design easier to reason about and to explain.
- **Prisma over a raw query builder:** type-safe queries, painless migrations, and a schema that doubles as documentation of the data model.
- **PostgreSQL:** the de-facto standard for relational data in production systems; pairs naturally with Prisma.
- **Zod:** schema validation that's also used to infer TypeScript types, avoiding duplication between runtime validation and compile-time types.
- **JWT with access + refresh tokens:** short-lived access tokens limit the blast radius of a leaked token, while refresh tokens keep the UX smooth.

## Project Structure

```
task-manager-api/
├── prisma/
│   ├── schema.prisma       # Data model (User, Task)
│   └── seed.ts             # Demo data seeder
├── src/
│   ├── config/
│   │   ├── env.ts          # Centralized, validated environment config
│   │   └── db.ts           # Prisma client singleton
│   ├── middlewares/
│   │   ├── auth.middleware.ts     # JWT verification + role guard
│   │   ├── validate.middleware.ts # Zod request validation
│   │   └── error.middleware.ts    # Centralized error handling
│   ├── modules/
│   │   ├── auth/
│   │   │   ├── auth.routes.ts
│   │   │   ├── auth.controller.ts
│   │   │   ├── auth.service.ts
│   │   │   └── auth.schema.ts
│   │   └── tasks/
│   │       ├── tasks.routes.ts
│   │       ├── tasks.controller.ts
│   │       ├── tasks.service.ts
│   │       └── tasks.schema.ts
│   ├── utils/
│   │   ├── ApiError.ts     # Typed application error
│   │   ├── jwt.ts          # Token signing/verification helpers
│   │   └── pagination.ts   # Pagination parsing + metadata builder
│   ├── app.ts               # Express app (middleware + routes wiring)
│   └── server.ts            # Entry point
├── tests/
│   ├── auth.test.ts
│   └── tasks.test.ts
├── docker-compose.yml
├── Dockerfile
├── .env.example
└── package.json
```

Each module (`auth`, `tasks`) follows the same layering: **routes** define the HTTP surface, **controllers** handle req/res, **services** hold business logic, and **schemas** validate input. This keeps concerns separated and makes the codebase easy to extend with new resources.

## Getting Started

### Option A: Docker (recommended)

This spins up the API and a PostgreSQL database together, with migrations applied automatically.

```bash
git clone <this-repo-url>
cd task-manager-api
docker compose up --build
```

The API will be available at `http://localhost:3000`.

### Option B: Local setup

Requires Node.js 22+ and a running PostgreSQL instance.

```bash
git clone <this-repo-url>
cd task-manager-api

# 1. Install dependencies
npm install

# 2. Configure environment variables
cp .env.example .env
# then edit .env with your own DATABASE_URL and JWT secrets

# 3. Apply database migrations
npm run prisma:migrate

# 4. (Optional) Seed demo data
npm run prisma:seed

# 5. Start the dev server (with hot reload)
npm run dev
```

The API will be available at `http://localhost:3000`. Check `GET /health` to confirm it's running.

## Environment Variables

See [`.env.example`](./.env.example) for the full list. Key variables:

| Variable                | Description                                  |
|--------------------------|-----------------------------------------------|
| `DATABASE_URL`           | PostgreSQL connection string                 |
| `JWT_SECRET`              | Secret used to sign access tokens            |
| `JWT_REFRESH_SECRET`      | Secret used to sign refresh tokens           |
| `JWT_EXPIRES_IN`          | Access token lifetime (default `15m`)        |
| `JWT_REFRESH_EXPIRES_IN`  | Refresh token lifetime (default `7d`)        |

## API Documentation

All responses follow a consistent envelope:

```json
{ "success": true, "data": { /* ... */ } }
```

or, on error:

```json
{ "success": false, "message": "Human-readable error message", "details": { /* optional */ } }
```

### Auth Endpoints

| Method | Endpoint             | Description                          | Auth required |
|--------|-----------------------|----------------------------------------|:--------------:|
| POST   | `/api/auth/register`  | Create a new account                  | No             |
| POST   | `/api/auth/login`     | Authenticate and receive tokens       | No             |
| POST   | `/api/auth/refresh`   | Exchange a refresh token for a new access token | No |

**Register**

```http
POST /api/auth/register
Content-Type: application/json

{
  "name": "Jane Doe",
  "email": "jane@example.com",
  "password": "Password123"
}
```

Response `201 Created`:

```json
{
  "success": true,
  "data": {
    "user": { "id": "...", "name": "Jane Doe", "email": "jane@example.com", "role": "USER" },
    "accessToken": "...",
    "refreshToken": "..."
  }
}
```

**Login**

```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "jane@example.com",
  "password": "Password123"
}
```

### Task Endpoints

All task endpoints require an `Authorization: Bearer <accessToken>` header. Tasks are always scoped to the authenticated user — no user can see or modify another user's tasks.

| Method | Endpoint          | Description                        |
|--------|--------------------|-------------------------------------|
| GET    | `/api/tasks`       | List tasks (filter, search, sort, paginate) |
| GET    | `/api/tasks/:id`   | Get a single task                  |
| POST   | `/api/tasks`       | Create a task                      |
| PATCH  | `/api/tasks/:id`   | Update a task                      |
| DELETE | `/api/tasks/:id`   | Delete a task                      |

**Create a task**

```http
POST /api/tasks
Authorization: Bearer <accessToken>
Content-Type: application/json

{
  "title": "Write project documentation",
  "description": "Cover setup, endpoints and design decisions",
  "priority": "HIGH",
  "dueDate": "2026-08-30T00:00:00.000Z"
}
```

**List tasks**

```http
GET /api/tasks?page=1&limit=10&status=PENDING&priority=HIGH&search=doc&sortBy=dueDate&sortOrder=asc
Authorization: Bearer <accessToken>
```

Response `200 OK`:

```json
{
  "success": true,
  "tasks": [ /* array of task objects */ ],
  "pagination": {
    "total": 23,
    "currentPage": 1,
    "totalPages": 3,
    "limit": 10,
    "hasNextPage": true,
    "hasPrevPage": false
  }
}
```

Valid `status` values: `PENDING`, `IN_PROGRESS`, `COMPLETED`, `ARCHIVED`.
Valid `priority` values: `LOW`, `MEDIUM`, `HIGH`.

## Filtering, Sorting & Pagination

- **Filtering:** `status` and `priority` query params filter exact matches; `search` performs a case-insensitive match against `title` and `description`.
- **Sorting:** `sortBy` (`createdAt`, `dueDate`, `priority`, `title`) and `sortOrder` (`asc`, `desc`) control ordering. Defaults to `createdAt desc`.
- **Pagination:** `page` (default `1`) and `limit` (default `10`, capped at `100`) control the page window. The response always includes a `pagination` object with `total`, `totalPages`, `hasNextPage` and `hasPrevPage` so the client never has to compute this itself.

## Running Tests

```bash
npm test
```

Tests run against the database configured in `DATABASE_URL`, using Supertest to exercise the Express app end-to-end (registration, login, and the full task CRUD lifecycle including filtering and pagination). Test data is cleaned up in `afterAll` hooks.

## Design Decisions & Trade-offs

- **Ownership scoping at the query level:** every task query filters by `ownerId` at the database layer (not just checked after fetching), so there's no path where one user's data can leak into another user's response.
- **Refresh tokens are stateless (JWT-based) rather than stored in the database.** This keeps the implementation simple and horizontally scalable, at the cost of not being able to revoke a specific refresh token before it expires. A production system handling sensitive data would likely store refresh tokens (or their hashes) server-side to support revocation and "logout everywhere."
- **Validation lives in dedicated Zod schemas per module**, decoupled from Express, so the same schemas could be reused (e.g. in a queue worker) without pulling in HTTP-specific code.
- **Errors are centralized in one middleware** (`error.middleware.ts`) rather than handled ad-hoc in each controller, so every endpoint returns a consistent error shape and adding new error types is a one-line change.
- **Soft delete was intentionally left out** in favor of a real `DELETE`, to keep the scope focused. The `ARCHIVED` status covers the common "hide without deleting" use case.

## Possible Improvements

Given more time, the next additions would be:

- Rate limiting on auth endpoints to mitigate brute-force attempts
- API documentation via Swagger/OpenAPI (auto-generated from the Zod schemas)
- Refresh token revocation via a server-side token store
- Role-based access control expanded beyond the current `USER`/`ADMIN` scaffold (e.g. shared/team tasks)
- CI pipeline (GitHub Actions) running lint, type-check and tests on every push

---

**Demo credentials** (after running `npm run prisma:seed`): `demo@example.com` / `Password123!`
