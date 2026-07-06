# Team Access Control API

Multi-tenant IAM-style backend built with Express, TypeScript, PostgreSQL, and Redis. Provides JWT authentication with refresh-token rotation, role-based access control (RBAC), team invitations, session management, audit logs, and Redis-backed rate limiting.

---

## Features

- **Authentication** — Signup, login, logout, token refresh, and `/auth/me`
- **Organizations** — Create orgs; owner gets automatic membership
- **RBAC** — Roles (`owner`, `admin`, `member`, `viewer`) with granular permissions
- **Invitations** — Invite users to orgs; accept flow with token validation
- **Sessions** — List and revoke active sessions
- **Audit logs** — Organization-scoped activity history
- **Rate limiting** — Redis-backed limits on auth endpoints
- **API docs** — Swagger UI at `/docs` (OpenAPI 3.0 spec included)

---

## Tech Stack

| Layer        | Technology                          |
|-------------|--------------------------------------|
| Runtime     | Node.js 22, TypeScript, Express      |
| Database    | PostgreSQL 16 (Prisma ORM)           |
| Cache       | Redis 7                              |
| Auth        | JWT (access) + opaque refresh tokens |
| Passwords   | Argon2                               |
| Validation  | Zod                                  |
| Testing     | Jest + Supertest                     |
| Container   | Docker multi-stage build             |

---

## Prerequisites

- **Node.js** 22+
- **npm** 10+
- **Docker** & **Docker Compose** (for local Postgres + Redis)
- **Git**

---

## Project Structure

```
team-access-control-api/
├── prisma/
│   ├── schema.prisma          # Data models
│   ├── seed.ts                # Roles & permissions bootstrap
│   └── migrations/            # SQL migrations
├── src/
│   ├── app.ts                 # Express app wiring
│   ├── index.ts               # Server entry point
│   ├── config/                # env, db, redis, swagger
│   ├── middleware/            # auth, RBAC, rate limit, errors
│   ├── modules/               # auth, orgs, invitations, sessions, audit
│   └── utils/                 # helpers, tokens, audit writer
├── tests/
│   ├── integration/           # API integration tests
│   └── helpers/               # test utilities
├── openapi.yaml               # OpenAPI specification
├── docker-compose.yml         # Local Postgres + Redis
├── Dockerfile                 # Production container
└── gitbackdate.sh             # Optional: backdated git history script
```

---

## Local Setup

### 1. Clone and install

```bash
git clone https://github.com/udita-0707/Team-Access-Control-API.git
cd Team-Access-Control-API
npm install
```

### 2. Start infrastructure

```bash
docker compose up -d
```

This starts:

- **Postgres** on `localhost:5432` (db: `team_access_control`)
- **Redis** on `localhost:6379`

### 3. Configure environment

```bash
cp .env.example .env
```

Edit `.env` if needed. Defaults work with Docker Compose:

| Variable               | Description                          | Example / default                                      |
|------------------------|--------------------------------------|--------------------------------------------------------|
| `NODE_ENV`             | Environment                          | `development`                                          |
| `PORT`                 | HTTP port                            | `3000`                                                 |
| `DATABASE_URL`         | Postgres connection string           | `postgresql://postgres:postgres@localhost:5432/team_access_control?schema=public` |
| `REDIS_URL`            | Redis connection string              | `redis://localhost:6379`                               |
| `JWT_ACCESS_SECRET`    | Secret for signing access tokens     | Long random string (≥ 32 chars)                        |
| `JWT_ACCESS_EXPIRES_IN`| Access token TTL                     | `15m`                                                  |
| `JWT_REFRESH_EXPIRES_IN`| Refresh token TTL                   | `7d`                                                   |
| `INVITE_EXPIRES_IN`    | Invitation token TTL                 | `72h`                                                  |

> **Never commit `.env`.** It is listed in `.gitignore`. Only commit `.env.example` and `.env.test`.

Generate a secure JWT secret:

```bash
openssl rand -base64 32
```

### 4. Run migrations and seed

```bash
npm run prisma:migrate
npx tsx prisma/seed.ts
```

Seed is idempotent — safe to run multiple times. It creates roles and permissions:

| Role    | Permissions                                      |
|---------|--------------------------------------------------|
| owner   | `users.read`, `users.invite`, `projects.write`, `billing.read` |
| admin   | `users.read`, `users.invite`, `projects.write`   |
| member  | `users.read`, `projects.write`                   |
| viewer  | `users.read`                                     |

### 5. Start the dev server

```bash
npm run dev
```

Server runs at **http://localhost:3000**

---

## Scripts

| Command                    | Description                              |
|----------------------------|------------------------------------------|
| `npm run dev`              | Start dev server with hot reload         |
| `npm run build`            | Compile TypeScript to `dist/`            |
| `npm start`                | Run compiled app                         |
| `npm run start:prod`       | Migrate + start (production)             |
| `npm run prisma:migrate`   | Create/apply dev migrations              |
| `npm run prisma:studio`    | Open Prisma Studio                       |
| `npm test`                 | Run all tests                            |
| `npm run test:integration` | Run integration tests (serial)           |

---

## API Endpoints

Interactive docs: **http://localhost:3000/docs**

### Health

| Method | Path      | Auth | Description     |
|--------|-----------|------|-----------------|
| GET    | `/health` | No   | Health check    |

### Auth (`/auth`)

| Method | Path           | Auth | Description              |
|--------|----------------|------|--------------------------|
| POST   | `/auth/signup` | No   | Register new user        |
| POST   | `/auth/login`    | No   | Login, get tokens        |
| POST   | `/auth/refresh`  | No   | Rotate refresh token     |
| POST   | `/auth/logout`   | No   | Revoke session           |
| GET    | `/auth/me`       | Yes  | Current user profile     |

### Organizations (`/orgs`)

| Method | Path    | Auth | Permission | Description        |
|--------|---------|------|------------|--------------------|
| POST   | `/orgs` | Yes  | —          | Create organization|

### Memberships (`/orgs/:orgId`)

| Method | Path                              | Auth | Permission       | Description           |
|--------|-----------------------------------|------|------------------|-----------------------|
| GET    | `/orgs/:orgId/memberships`        | Yes  | `users.read`     | List org members      |
| GET    | `/orgs/:orgId/test-permission`    | Yes  | `projects.write` | RBAC smoke endpoint   |

### Invitations

| Method | Path                              | Auth | Permission     | Description          |
|--------|-----------------------------------|------|----------------|----------------------|
| POST   | `/orgs/:orgId/invitations`        | Yes  | `users.invite` | Send invitation      |
| POST   | `/invitations/accept`             | Yes  | —              | Accept invitation    |

### Sessions (`/sessions`)

| Method | Path                     | Auth | Description              |
|--------|--------------------------|------|--------------------------|
| GET    | `/sessions`              | Yes  | List active sessions     |
| DELETE | `/sessions/:sessionId`   | Yes  | Revoke a session         |

### Audit (`/orgs/:orgId`)

| Method | Path                        | Auth | Permission   | Description        |
|--------|-----------------------------|------|--------------|----------------------|
| GET    | `/orgs/:orgId/audit-logs`   | Yes  | `users.read` | List audit entries   |

### Authentication

Protected routes require:

```
Authorization: Bearer <accessToken>
```

---

## Testing

Ensure Docker Compose is running and `.env.test` is configured (included in the repo).

```bash
npm run test:integration
```

Integration tests cover:

- Auth (signup, login, refresh, logout)
- RBAC permission enforcement
- Invitations flow
- Session management
- Rate limiting

---

## Docker (Production Build)

```bash
docker build -t tac-api .

docker run --rm -p 3000:3000 \
  -e NODE_ENV=production \
  -e DATABASE_URL="postgresql://postgres:postgres@host.docker.internal:5432/team_access_control" \
  -e REDIS_URL="redis://host.docker.internal:6379" \
  -e JWT_ACCESS_SECRET="local-docker-test-secret-min-32-chars" \
  -e JWT_ACCESS_EXPIRES_IN=15m \
  -e JWT_REFRESH_EXPIRES_IN=7d \
  -e INVITE_EXPIRES_IN=72h \
  tac-api
```

Container startup runs `prisma migrate deploy` then starts the server.

---

## Troubleshooting

| Symptom | Likely cause | Fix |
|---------|--------------|-----|
| `Missing required environment variable` | `.env` not configured | Copy `.env.example` → `.env` |
| Prisma migrate fails | Postgres not running | `docker compose up -d` |
| Redis connection error | Redis not running | `docker compose up -d` |
| All RBAC routes return 403 | Seed not run | `npx tsx prisma/seed.ts` |
| Rate limit errors in dev | Too many test requests | Wait 15 min or restart Redis |

---

## Security

- Rotate `JWT_ACCESS_SECRET` immediately if exposed
- Refresh tokens are hashed and rotated on each use
- Passwords hashed with Argon2
- Rate limiting on signup, login, and refresh endpoints

---

## License

Private project — all rights reserved.
