# Deploy to Railway — Team Access Control API

Manual deployment guide for Project 01. **Do not commit secrets.** Railway injects infrastructure URLs; you supply application secrets.

---

## Prerequisites

- GitHub repo with this project pushed
- [Railway](https://railway.app) account
- Docker builds locally (optional sanity check): `docker build -t tac-api .`

---

## 1. Create a Railway project

1. In Railway dashboard → **New Project** → **Deploy from GitHub repo**
2. Select the repository containing `team-access-control-api`
3. Set the **Root Directory** to `team-access-control-api` if the repo is the parent `project-details` monorepo

---

## 2. Add managed Postgres and Redis

In the same Railway project:

1. **+ New** → **Database** → **PostgreSQL**
2. **+ New** → **Database** → **Redis**

Railway creates two plugin services and exposes connection variables.

### Auto-injected by Railway (via service references)

When you **link** the Postgres and Redis plugins to your API service, Railway auto-provides:

| Variable | Source |
|----------|--------|
| `DATABASE_URL` | PostgreSQL plugin (private networking URL) |
| `REDIS_URL` | Redis plugin (connection string) |

**How to link:** open your **API service** → **Variables** → **Add Reference** → select the Postgres plugin’s `DATABASE_URL` and the Redis plugin’s `REDIS_URL`.

You do **not** need to copy-paste these URLs manually if references are set up correctly.

---

## 3. Set variables manually in Railway

In the **API service** → **Variables**, add:

| Variable | Example / notes |
|----------|-----------------|
| `NODE_ENV` | `production` |
| `JWT_ACCESS_SECRET` | Long random string (≥ 32 chars). Generate: `openssl rand -base64 32` |
| `JWT_ACCESS_EXPIRES_IN` | `15m` |
| `JWT_REFRESH_EXPIRES_IN` | `7d` |
| `INVITE_EXPIRES_IN` | `72h` |

### Provided automatically (do not override unless you know why)

| Variable | Source |
|----------|--------|
| `PORT` | Railway assigns per deployment |
| `DATABASE_URL` | Postgres plugin reference |
| `REDIS_URL` | Redis plugin reference |

---

## 4. Build and start command

Railway detects the **Dockerfile** at the service root.

Container startup sequence (from `CMD`):

```bash
npx prisma migrate deploy && node dist/index.js
```

- Applies pending SQL migrations to production Postgres
- Starts the Express server on `$PORT`

No separate `npm run build` in Railway — the Dockerfile multi-stage build handles compile + `prisma generate`.

---

## 5. Post-deploy checks

1. **Health:** `GET https://<your-railway-domain>/health` → `{ "status": "ok" }`
2. **Docs:** `GET https://<your-railway-domain>/docs` → Swagger UI
3. **Logs:** Railway → API service → **Deployments** → view logs for:
   - `[startup] Environment loaded (production): NODE_ENV, PORT, DATABASE_URL, ...`
   - `Server listening on port ...`
   - Prisma migrate output: `No pending migrations` or applied migration names

---

## 6. Seed roles/permissions (one-time)

The Dockerfile does **not** run `prisma db seed` automatically (seed is for local/dev bootstrap).

**Option A — Railway shell (if available):**

```bash
npx tsx prisma/seed.ts
```

**Option B — run locally against Railway Postgres:**

```bash
DATABASE_URL="<railway-postgres-url>" npx tsx prisma/seed.ts
```

Seed is idempotent (upserts roles + permissions). Run once after first deploy.

---

## 7. Local Docker smoke test (optional)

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

Requires local Postgres/Redis reachable from the container.

---

## Troubleshooting

| Symptom | Likely cause |
|---------|----------------|
| Crash on boot: `Missing required environment variable: REDIS_URL` | Redis plugin not linked; `NODE_ENV=production` forbids localhost fallback |
| Crash on boot: missing JWT vars | Set all manual variables from section 3 |
| `prisma migrate deploy` fails | `DATABASE_URL` wrong or Postgres not reachable from API service |
| 502 / service unhealthy | Check `PORT` is not hardcoded in app — server uses `process.env.PORT` |
| RBAC routes all 403 | Seed not run — roles/permissions tables empty |

---

## Security reminders

- Never commit `.env` or paste production secrets into the repo
- Rotate `JWT_ACCESS_SECRET` if exposed
- Railway Postgres/Redis use private networking when services are in the same project
