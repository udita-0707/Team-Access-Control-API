# ---- Build stage ----
FROM node:22-alpine AS builder

WORKDIR /app

# argon2 and prisma engines need native build tooling
RUN apk add --no-cache python3 make g++

COPY package.json package-lock.json ./
COPY prisma ./prisma
COPY prisma.config.ts ./

<<<<<<< HEAD

=======
>>>>>>> ac2b99c (Fix runtime Docker build: reuse builder node_modules, skip redundant prisma generate)
# prisma.config.ts requires DATABASE_URL at config load; Railway only injects it at runtime.
# prisma generate does not connect to the DB — a placeholder is safe here.
ARG DATABASE_URL="postgresql://placeholder:placeholder@localhost:5432/placeholder"
ENV DATABASE_URL=$DATABASE_URL

RUN npm ci

COPY tsconfig.json ./
COPY src ./src

RUN npm run build

# Drop devDependencies (keep generated client + native modules already built above)
RUN npm prune --omit=dev

# ---- Runtime stage ----
FROM node:22-alpine AS runtime

WORKDIR /app

RUN apk add --no-cache python3 make g++

ENV NODE_ENV=production

COPY package.json package-lock.json ./
COPY prisma.config.ts ./
COPY prisma ./prisma
COPY openapi.yaml ./

<<<<<<< HEAD
# Production deps only; prisma CLI is required for `migrate deploy` at container boot.
# Inline placeholder scoped to this RUN only — real DATABASE_URL comes from Railway at container start.
RUN DATABASE_URL="postgresql://placeholder:placeholder@localhost:5432/placeholder" \
    npm ci --omit=dev \
    && npm install prisma@7.8.0 --no-save


=======
# Reuse builder's production node_modules (Prisma client + argon2 already built/generated).
# No npm ci here — postinstall would re-run prisma generate and require DATABASE_URL at build time.
COPY --from=builder /app/node_modules ./node_modules
>>>>>>> ac2b99c (Fix runtime Docker build: reuse builder node_modules, skip redundant prisma generate)
COPY --from=builder /app/dist ./dist

# Prisma CLI for `migrate deploy` at container boot (devDependency, not included after prune)
RUN npm install prisma@7.8.0 --no-save --ignore-scripts

# Railway injects PORT; default matches local Docker runs
ENV PORT=3000
EXPOSE 3000

CMD ["sh", "-c", "npx prisma migrate deploy && node dist/index.js"]
