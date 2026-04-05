# 💰 Finance Dashboard Backend

A production-ready RESTful API for managing financial records with role-based access control, built with Node.js, Express, TypeScript, Prisma, and PostgreSQL.

![Node.js](https://img.shields.io/badge/Node.js-18+-339933?style=flat-square&logo=node.js)
![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?style=flat-square&logo=typescript)
![Express](https://img.shields.io/badge/Express-5.x-000000?style=flat-square&logo=express)
![Prisma](https://img.shields.io/badge/Prisma-6.x-2D3748?style=flat-square&logo=prisma)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-15-4169E1?style=flat-square&logo=postgresql)
![Redis](https://img.shields.io/badge/Redis-7-DC382D?style=flat-square&logo=redis)
![Docker](https://img.shields.io/badge/Docker-ready-2496ED?style=flat-square&logo=docker)

---

## 📋 Table of Contents

- [Overview](#-overview)
- [Features](#-features)
- [System Architecture](#-system-architecture)
- [Database Schema](#-database-schema)
- [Role-Based Access Control](#-role-based-access-control)
- [API Documentation](#-api-documentation)
- [Request Lifecycle](#-request-lifecycle)
- [Setup Instructions](#-setup-instructions)
- [Project Structure](#-project-structure)
- [Design Decisions](#-design-decisions)
- [Docker Deployment](#-docker-deployment)
- [Future Improvements](#-future-improvements)

---

## 🧭 Overview

Finance Dashboard Backend is a secure, scalable REST API that powers a multi-role financial management platform. It enables organizations to track income and expenses, generate analytics, and enforce strict access control across three distinct user roles: **Admin**, **Analyst**, and **Viewer**.

The API is built on a clean layered architecture with JWT authentication, Redis-backed rate limiting, Zod schema validation, and structured Winston logging — designed for maintainability and production use.

---

## ✨ Features

- 🔐 **JWT Authentication** — Stateless token-based auth with role and status embedded in the payload
- 👥 **Role-Based Access Control (RBAC)** — Granular permission enforcement via `ADMIN`, `ANALYST`, and `VIEWER` roles
- 📊 **Financial Records CRUD** — Create, update, soft-delete, and query income/expense records
- 📈 **Analytics Engine** — Category breakdown, monthly trends, cashflow summaries, top expenses, and per-user breakdowns
- 🧾 **Viewer Dashboard** — Paginated record listing, recent activity feed, and trend graphs for read-only roles
- 🛡️ **Redis Rate Limiting** — Per-user and per-IP rate limiting on all sensitive endpoints
- ✅ **Zod Validation** — End-to-end request validation (body, params, query) with strict schema enforcement
- 🪵 **Structured Logging** — Morgan HTTP logging + Winston file/console logger with error separation
- 🐳 **Docker + NGINX** — Fully containerized deployment with reverse proxy and health checks
- 🧪 **Test Suite** — Unit and integration tests with Jest and Supertest

---

## 🏗 System Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                          Client / Browser                        │
└──────────────────────────────┬──────────────────────────────────┘
                               │ HTTP
                               ▼
┌─────────────────────────────────────────────────────────────────┐
│                         NGINX (Port 80)                          │
│                      Reverse Proxy / Load Balancer               │
└──────────────────────────────┬──────────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────────┐
│                   Express Application (Port 3000)                │
│                                                                  │
│  ┌────────────────────────────────────────────────────────────┐  │
│  │                     Middleware Pipeline                     │  │
│  │  Morgan Logger → Auth (JWT) → Authorize (RBAC) →           │  │
│  │  Rate Limiter (Redis) → Zod Validate                        │  │
│  └────────────────────────────────────────────────────────────┘  │
│                                                                  │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌───────────────┐   │
│  │   Auth   │  │  Users   │  │ Records  │  │  Analytics /  │   │
│  │ Module   │  │  Module  │  │  Module  │  │  Viewer Mod.  │   │
│  └────┬─────┘  └────┬─────┘  └────┬─────┘  └──────┬────────┘   │
│       │             │             │                │             │
│  ┌────▼─────────────▼─────────────▼────────────────▼──────────┐  │
│  │                    Service Layer                            │  │
│  └──────────────────────────────┬──────────────────────────────┘  │
│                                 │                                │
│  ┌──────────────────────────────▼──────────────────────────────┐  │
│  │                    Prisma ORM Client                        │  │
│  └──────────────────────────────┬──────────────────────────────┘  │
└─────────────────────────────────┼────────────────────────────────┘
                                  │
              ┌───────────────────┴──────────────────┐
              │                                      │
              ▼                                      ▼
   ┌─────────────────────┐              ┌─────────────────────┐
   │  PostgreSQL (5432)  │              │    Redis (6379)      │
   │  Primary Data Store │              │  Rate Limit Cache    │
   └─────────────────────┘              └─────────────────────┘
```

### Layer Responsibilities

| Layer          | Responsibility                                                       |
|----------------|----------------------------------------------------------------------|
| **Controller** | Parse request, call service, send HTTP response                      |
| **Service**    | Business logic, data transformation, Prisma queries                  |
| **Prisma**     | Database access, query building, schema management                   |
| **Middleware** | Cross-cutting concerns: auth, RBAC, validation, rate limiting, logs  |

---

## 🗄 Database Schema

### Entity Relationship

```
┌──────────────────────────┐         ┌──────────────────────────────┐
│          User             │         │            Record             │
├──────────────────────────┤         ├──────────────────────────────┤
│ id        String (UUID)  │◄────────│ id        String (UUID)      │
│ name      String         │  1   *  │ amount    Float              │
│ email     String UNIQUE  │         │ type      RecordType         │
│ password  String         │         │ category  String             │
│ role      Role           │         │ currency  String (INR)       │
│ status    Status         │         │ date      DateTime           │
│ createdAt DateTime       │         │ notes     String?            │
│ updatedAt DateTime       │         │ userId    String (FK)        │
│ deletedAt DateTime?      │         │ createdAt DateTime           │
└──────────────────────────┘         │ updatedAt DateTime           │
                                     │ deletedAt DateTime?          │
                                     └──────────────────────────────┘
```

### User Table

| Column      | Type       | Constraints                      |
|-------------|------------|----------------------------------|
| `id`        | `String`   | Primary Key, UUID, auto-generated |
| `name`      | `String`   | Required                         |
| `email`     | `String`   | Required, Unique, Indexed        |
| `password`  | `String`   | Required, bcrypt hashed          |
| `role`      | `Role`     | Default: `VIEWER`                |
| `status`    | `Status`   | Default: `ACTIVE`                |
| `createdAt` | `DateTime` | Auto-set on creation             |
| `updatedAt` | `DateTime` | Auto-updated on change           |
| `deletedAt` | `DateTime?`| Nullable — soft delete           |

### Record Table

| Column      | Type         | Constraints                      |
|-------------|--------------|----------------------------------|
| `id`        | `String`     | Primary Key, UUID, auto-generated |
| `amount`    | `Float`      | Required, positive               |
| `type`      | `RecordType` | Required — `INCOME` or `EXPENSE` |
| `category`  | `String`     | Required, Indexed                |
| `currency`  | `String`     | Default: `INR`                   |
| `date`      | `DateTime`   | Required, Indexed                |
| `notes`     | `String?`    | Optional                         |
| `userId`    | `String`     | Foreign Key → `User.id`, Indexed |
| `createdAt` | `DateTime`   | Auto-set on creation             |
| `updatedAt` | `DateTime`   | Auto-updated on change           |
| `deletedAt` | `DateTime?`  | Nullable — soft delete           |

### Enums

```typescript
enum Role       { VIEWER | ANALYST | ADMIN }
enum Status     { ACTIVE | INACTIVE }
enum RecordType { INCOME | EXPENSE }
```

---

## 🔐 Role-Based Access Control

### Permission Matrix

| Endpoint / Action                  | VIEWER | ANALYST | ADMIN |
|------------------------------------|:------:|:-------:|:-----:|
| **Auth**                           |        |         |       |
| `POST /auth/login`                 | ✅     | ✅      | ✅    |
| **User Management**                |        |         |       |
| `POST /users` — Create user        | ❌     | ❌      | ✅    |
| `GET /users` — List all users      | ❌     | ❌      | ✅    |
| `GET /users/:id` — Get user by ID  | ❌     | ✅      | ✅    |
| `PATCH /users/self` — Update self  | ✅     | ✅      | ✅    |
| `PATCH /users/:id/role`            | ❌     | ❌      | ✅    |
| `PATCH /users/:id/status`          | ❌     | ❌      | ✅    |
| `DELETE /users/:id`                | ❌     | ❌      | ✅    |
| **Records (Write)**                |        |         |       |
| `POST /records` — Create record    | ❌     | ❌      | ✅    |
| `PATCH /records/:id` — Update      | ❌     | ❌      | ✅    |
| `DELETE /records/:id` — Delete     | ❌     | ❌      | ✅    |
| **Viewer (Read)**                  |        |         |       |
| `GET /viewer/records`              | ✅     | ✅      | ✅    |
| `GET /viewer/records/:id`          | ✅     | ✅      | ✅    |
| `GET /viewer/dashboard/summary`    | ✅     | ✅      | ✅    |
| `GET /viewer/dashboard/recent-activity` | ✅ | ✅   | ✅    |
| `GET /viewer/dashboard/trends`     | ✅     | ✅      | ✅    |
| **Analytics**                      |        |         |       |
| `GET /analytics/category-breakdown`| ❌     | ✅      | ✅    |
| `GET /analytics/monthly`           | ❌     | ✅      | ✅    |
| `GET /analytics/cashflow`          | ❌     | ✅      | ✅    |
| `GET /analytics/top-expenses`      | ❌     | ✅      | ✅    |
| `GET /analytics/user-breakdown`    | ❌     | ✅      | ✅    |

---

## 📡 API Documentation

**Base URL:** `http://localhost:3000/api/v1`

All protected endpoints require the `Authorization: Bearer <token>` header.

---

### 🔑 Auth

#### `POST /auth/login`

Authenticate a user and receive a JWT token.

> Rate limit: 5 requests / 60s per IP

**Request**
```json
{
  "email": "admin@example.com",
  "password": "secret123"
}
```

**Response `200 OK`**
```json
{
  "success": true,
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Response `401 Unauthorized`**
```json
{
  "success": false,
  "message": "Invalid credentials"
}
```

---

### 👤 Users

> All `/users` routes require `Authorization: Bearer <token>`
> Rate limit: 50 requests / 60s per user

#### `POST /users` — Create User *(ADMIN only)*

**Request**
```json
{
  "name": "Jane Doe",
  "email": "jane@example.com",
  "password": "password123",
  "role": "ANALYST"
}
```

**Response `201 Created`**
```json
{
  "success": true,
  "data": {
    "id": "a1b2c3d4-...",
    "name": "Jane Doe",
    "email": "jane@example.com",
    "role": "ANALYST",
    "status": "ACTIVE",
    "createdAt": "2026-04-05T08:00:00.000Z"
  }
}
```

---

#### `GET /users` — List All Users *(ADMIN only)*

**Query Parameters**

| Param   | Type     | Default | Description         |
|---------|----------|---------|---------------------|
| `page`  | `number` | `1`     | Page number         |
| `limit` | `number` | `10`    | Results per page    |

**Response `200 OK`**
```json
{
  "success": true,
  "data": [
    {
      "id": "a1b2c3d4-...",
      "name": "Jane Doe",
      "email": "jane@example.com",
      "role": "ANALYST",
      "status": "ACTIVE"
    }
  ],
  "meta": {
    "page": 1,
    "limit": 10,
    "total": 42
  }
}
```

---

#### `GET /users/:id` — Get User by ID *(ADMIN, ANALYST)*

**Response `200 OK`**
```json
{
  "success": true,
  "data": {
    "id": "a1b2c3d4-...",
    "name": "Jane Doe",
    "email": "jane@example.com",
    "role": "ANALYST",
    "status": "ACTIVE"
  }
}
```

---

#### `PATCH /users/self` — Update Own Profile *(All roles)*

**Request**
```json
{
  "name": "Jane Smith",
  "email": "janesmith@example.com"
}
```

---

#### `PATCH /users/:id/role` — Update User Role *(ADMIN only)*

**Request**
```json
{ "role": "ANALYST" }
```

---

#### `PATCH /users/:id/status` — Update User Status *(ADMIN only)*

**Request**
```json
{ "status": "INACTIVE" }
```

---

#### `DELETE /users/:id` — Soft Delete User *(ADMIN only)*

**Response `200 OK`**
```json
{
  "success": true,
  "message": "User deleted successfully"
}
```

---

### 📝 Records

> All `/records` routes require `ADMIN` role.
> Rate limit: 100 requests / 60s per user

#### `POST /records` — Create Record

**Request**
```json
{
  "amount": 5000.00,
  "type": "INCOME",
  "category": "Salary",
  "currency": "INR",
  "date": "2026-04-01T00:00:00.000Z",
  "notes": "April salary credit"
}
```

**Response `201 Created`**
```json
{
  "success": true,
  "data": {
    "id": "r1e2c3o4-...",
    "amount": 5000,
    "type": "INCOME",
    "category": "Salary",
    "currency": "INR",
    "date": "2026-04-01T00:00:00.000Z",
    "notes": "April salary credit",
    "userId": "a1b2c3d4-...",
    "createdAt": "2026-04-05T08:00:00.000Z"
  }
}
```

---

#### `PATCH /records/:id` — Update Record

**Request**
```json
{
  "amount": 5500.00,
  "notes": "Corrected April salary"
}
```

---

#### `DELETE /records/:id` — Soft Delete Record

**Response `200 OK`**
```json
{
  "success": true,
  "message": "Record deleted successfully"
}
```

---

### 👁 Viewer (Read-Only Dashboard)

> Accessible by ALL roles. Rate limit: 120 requests / 60s per user.

#### `GET /viewer/records` — List Records (Paginated)

**Query Parameters**

| Param       | Type     | Default  | Description                   |
|-------------|----------|----------|-------------------------------|
| `page`      | `number` | `1`      | Page number                   |
| `limit`     | `number` | `10`     | Results per page (max 50)     |
| `type`      | `string` | —        | Filter by `INCOME` / `EXPENSE`|
| `category`  | `string` | —        | Filter by category name       |
| `startDate` | `string` | —        | ISO date range start          |
| `endDate`   | `string` | —        | ISO date range end            |
| `sortBy`    | `string` | `date`   | Sort field: `amount` / `date` |
| `order`     | `string` | `desc`   | `asc` / `desc`                |

**Response `200 OK`**
```json
{
  "success": true,
  "data": [
    {
      "id": "r1e2c3o4-...",
      "amount": 5000,
      "type": "INCOME",
      "category": "Salary",
      "currency": "INR",
      "date": "2026-04-01T00:00:00.000Z"
    }
  ],
  "meta": { "page": 1, "limit": 10, "total": 120 }
}
```

---

#### `GET /viewer/records/:id` — Get Single Record

#### `GET /viewer/dashboard/summary` — Financial Summary

**Response `200 OK`**
```json
{
  "success": true,
  "data": {
    "totalIncome": 150000,
    "totalExpense": 82000,
    "netBalance": 68000,
    "recordCount": 245
  }
}
```

---

#### `GET /viewer/dashboard/recent-activity`

**Query Parameters**

| Param   | Type     | Default | Description                    |
|---------|----------|---------|--------------------------------|
| `limit` | `number` | `5`     | Number of recent records (max 10) |

---

#### `GET /viewer/dashboard/trends`

**Query Parameters**

| Param       | Type     | Description       |
|-------------|----------|-------------------|
| `startDate` | `string` | ISO date start    |
| `endDate`   | `string` | ISO date end      |

---

### 📊 Analytics

> Requires `ANALYST` or `ADMIN` role. Rate limit: 120 requests / 60s per user.

| Endpoint                          | Description                              |
|-----------------------------------|------------------------------------------|
| `GET /analytics/category-breakdown` | Total income/expense grouped by category |
| `GET /analytics/monthly`          | Monthly income/expense trends            |
| `GET /analytics/cashflow`         | Net cashflow over a time period          |
| `GET /analytics/top-expenses`     | Highest expense records                  |
| `GET /analytics/user-breakdown`   | Record totals broken down per user       |

All analytics endpoints accept optional `startDate` and `endDate` query parameters.

---

### ❤️ Health

#### `GET /health`

Returns service health status. Used by Docker health checks.

**Response `200 OK`**
```json
{ "status": "ok", "uptime": 3600 }
```

---

## 🔄 Request Lifecycle

Every protected API request passes through the following middleware pipeline before reaching the controller:

```
Incoming Request
      │
      ▼
┌─────────────────────┐
│   Morgan Logger     │  HTTP method, path, status, response time
└──────────┬──────────┘
           │
           ▼
┌─────────────────────┐
│  Auth Middleware    │  Verifies Bearer JWT token
│  (auth.middleware)  │  Decodes { id, role, status }
│                     │  → 401 if missing/invalid/expired
└──────────┬──────────┘
           │
           ▼
┌─────────────────────┐
│ Authorize Middleware│  Checks req.user.role ∈ allowedRoles[]
│ (authorize.middlew) │  Checks req.user.status === ACTIVE
│                     │  → 403 if role insufficient or inactive
└──────────┬──────────┘
           │
           ▼
┌─────────────────────┐
│  Rate Limit (Redis) │  Sliding window counter per user/IP
│ (ratelimit.middlew) │  → 429 Too Many Requests if exceeded
└──────────┬──────────┘
           │
           ▼
┌─────────────────────┐
│  Zod Validation     │  Validates body / params / query
│ (validate.middlew)  │  → 400 Bad Request with error details
└──────────┬──────────┘
           │
           ▼
┌─────────────────────┐
│     Controller      │  Parses validated request data
└──────────┬──────────┘
           │
           ▼
┌─────────────────────┐
│    Service Layer    │  Business logic, error handling
└──────────┬──────────┘
           │
           ▼
┌─────────────────────┐
│     Prisma ORM      │  Database query → PostgreSQL
└──────────┬──────────┘
           │
           ▼
      HTTP Response
```

---

## ⚙️ Setup Instructions

### Prerequisites

- Node.js >= 18
- PostgreSQL >= 15
- Redis >= 7
- npm

### 1. Clone & Install

```bash
git clone https://github.com/your-org/finance-dashboard-backend.git
cd finance-dashboard-backend
npm install
```

### 2. Environment Variables

Create a `.env` file in the project root:

```env
# Database
DATABASE_URL=postgresql://<user>:<password>@localhost:5432/finance_dashboard

# JWT
JWT_SECRET=your_strong_secret_key_here
JWT_EXPIRES_IN=1d

# Redis
REDIS_URL=redis://localhost:6379

# Server
PORT=3000
```

> ⚠️ Never commit `.env` to version control. Use `.env.example` as a template.

### 3. Prisma Setup

```bash
# Generate Prisma client
npx prisma generate

# Run migrations
npx prisma migrate dev --name init

# Seed the database (creates default admin user)
npm run seed
```

### 4. Run the Application

```bash
# Development (hot-reload)
npm run dev

# Production build
npm run build
npm run start
```

### 5. Run Tests

```bash
npm run test
```

---

## 📁 Project Structure

```
finance-dashboard-backend/
├── prisma/
│   ├── schema.prisma            # Database schema & enums
│   ├── seed.ts                  # Database seeder
│   └── migrations/              # Prisma migration history
│
├── src/
│   ├── index.ts                 # App entry point
│   │
│   ├── config/
│   │   ├── prisma.ts            # Prisma client singleton
│   │   └── redis.ts             # Redis client & connection
│   │
│   ├── middlewares/
│   │   ├── auth.middleware.ts   # JWT verification
│   │   ├── authorize.middleware.ts # RBAC enforcement
│   │   ├── validate.middleware.ts  # Zod request validation
│   │   └── ratelimit.middleware.ts # Redis rate limiter
│   │
│   ├── modules/
│   │   ├── routes/
│   │   │   └── routes.ts        # Central route aggregator
│   │   ├── auth/                # Login, token issuance
│   │   ├── user/                # User CRUD, role/status mgmt
│   │   ├── record/              # Financial record CRUD (Admin)
│   │   ├── viewer/              # Read-only records & dashboard
│   │   ├── analytics/           # Aggregation & trend analytics
│   │   └── health/              # Health check endpoint
│   │
│   ├── utils/
│   │   ├── cache.ts             # Redis cache helpers
│   │   ├── logger.ts            # Winston logger config
│   │   └── morgan.ts            # HTTP request logger
│   │
│   ├── types/
│   │   └── express.d.ts         # Express Request type extension
│   │
│   └── tests/
│       ├── unit/                # Service & validation unit tests
│       ├── integeration/        # Route integration tests
│       ├── helpers/             # Prisma mock, cache mock, fixtures
│       └── jest.config.ts       # Jest configuration
│
├── nginx/
│   └── nginx.conf               # NGINX reverse proxy config
│
├── logs/
│   ├── combined.log             # All log output
│   └── error.log                # Error-level log output
│
├── Dockerfile                   # Multi-step container build
├── docker-compose.yml           # Full stack orchestration
├── .dockerignore
├── tsconfig.json
├── package.json
└── .env                         # Local environment variables
```

### Module Structure (per feature)

Each module follows a consistent 4-file pattern:

```
modules/<feature>/
├── <feature>.controller.ts   # Request/response handling
├── <feature>.service.ts      # Business logic & Prisma calls
├── <feature>.route.ts        # Route definitions + middleware
└── <feature>.validation.ts   # Zod input schemas
```

---

## 🧠 Design Decisions

### Prisma ORM
Prisma was chosen for its type-safe query builder, first-class TypeScript support, and auto-generated client from the schema. Its migration system (`prisma migrate`) provides a reliable, version-controlled approach to schema changes — eliminating raw SQL drift in team environments.

### Zod Validation
Zod serves as a single source of truth for input validation. Schemas are defined once and cover `body`, `params`, and `query` in a unified `validate` middleware. This prevents invalid data from ever reaching the service layer and produces consistent, descriptive error messages for API consumers.

### Layered Architecture (Controller → Service → Prisma)
Separating concerns into three distinct layers ensures that:
- **Controllers** remain thin — they only transform HTTP input/output
- **Services** contain all business logic and are independently testable
- **Prisma** is isolated behind services, making it easy to mock in tests or swap persistence strategies

### Redis Rate Limiting
Rate limiting is implemented at the middleware level using Redis as a sliding-window counter store. This approach is stateless at the app layer, survives horizontal scaling, and enforces limits per-user (for authenticated routes) or per-IP (for public routes like login).

### Soft Deletes
Both `User` and `Record` models use a `deletedAt` nullable timestamp instead of hard deletes. This preserves audit history, allows data recovery, and prevents cascading integrity issues in financial data.

### JWT with Role & Status Embedding
The JWT payload includes `{ id, role, status }`, allowing middleware to make access control decisions without a database round-trip on every request. Status is included to immediately block inactive users even if their token hasn't expired.

### Winston + Morgan Logging
Morgan handles structured HTTP access logging (method, path, status, duration) while Winston manages application-level logs (warnings, errors, access grants). Logs are split between `combined.log` and `error.log` for easy ops monitoring.

---

## 🐳 Docker Deployment

The project includes a full Docker Compose setup with four services: the backend app, PostgreSQL, Redis, and NGINX.

### Start All Services

```bash
docker-compose up --build --scale backend=3
```

### Services

| Service    | Image              | Port         | Description                     |
|------------|--------------------|--------------|---------------------------------|
| `backend`  | Custom build       | `3000` (int) | Express API server              |
| `db`       | `postgres:15-alpine` | `5432`     | PostgreSQL database             |
| `redis`    | `redis:7-alpine`   | `6379`       | Rate limit cache                |
| `nginx`    | `nginx:alpine`     | `80` → `3000`| Load Balancing and reverse proxy|

### NGINX Configuration

NGINX proxies all requests from port `80` to the backend on port `3000` with configured timeouts and upstream failover. The `/health` endpoint is directly proxied for container health checks. It acts as a **reverse proxy and load balancer** in front of multiple backend instances.


### Dockerfile Highlights

```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npx prisma generate
RUN npm run build
EXPOSE 3000
CMD sh -c "npx prisma migrate deploy && npm run start"
```

> Prisma migrations run automatically on container startup via `migrate deploy`.

### Stop Services

```bash
docker-compose down           # Stop containers
docker-compose down -v        # Stop and remove volumes (wipes DB)
```

---
## 📮 Postman Collection

You can test all API endpoints using the provided Postman collection.

### 📥 Import Collection

1. Open Postman
2. Click **Import**
3. Select the file:Finance.postman_collection.json
4. Import the collection into Postman
5. Update base URL if needed:
   - http://localhost:3000/api/v1  
   - or http://localhost/api/v1 (Docker + NGINX)
6. Run `POST /auth/login` to get JWT token
7. Add token in Authorization → Bearer Token

---

## 🔭 Future Improvements

- [ ] **Refresh Tokens** — Implement short-lived access tokens with rotating refresh tokens
- [ ] **Email Verification** — Require email confirmation on registration
- [ ] **Pagination Cursor** — Replace offset-based pagination with cursor-based for large datasets
- [ ] **Audit Log** — Track all write operations (`CREATE`, `UPDATE`, `DELETE`) to a dedicated audit table
- [ ] **File Attachments** — Allow receipt/invoice uploads linked to records (S3 / object storage)
- [ ] **Multi-currency Support** — Real-time currency conversion using an exchange rate API
- [ ] **Export API** — Export records to CSV/PDF with date range and filter support
- [ ] **Webhook Events** — Emit events for record creation/deletion to external systems
- [ ] **API Versioning Strategy** — Formalize `/v2` lifecycle management
- [ ] **OpenAPI / Swagger Docs** — Auto-generate interactive API documentation from Zod schemas

---



<p align="center">Built with TypeScript, Express, Prisma </p>