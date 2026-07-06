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
# prisma.config.ts requires DATABASE_URL at config load; Railway only injects it at runtime.
# generate does not connect to the DB — a placeholder is safe for build-time postinstall/generate.
ARG DATABASE_URL="postgresql://placeholder:placeholder@localhost:5432/placeholder"
ENV DATABASE_URL=$DATABASE_URL

>>>>>>> 0e0a541 (Team access control API — full MVP with Railway deploy prep)
RUN npm ci

COPY tsconfig.json ./
COPY src ./src

RUN npx prisma generate
RUN npm run build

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
# Production deps only; prisma CLI is required for `migrate deploy` at container boot
RUN npm ci --omit=dev \
  && npm install prisma@7.8.0 --no-save
=======
# Production deps only; prisma CLI is required for `migrate deploy` at container boot.
# Inline placeholder scoped to this RUN only — real DATABASE_URL comes from Railway at container start.
RUN DATABASE_URL="postgresql://placeholder:placeholder@localhost:5432/placeholder" \
    npm ci --omit=dev \
    && npm install prisma@7.8.0 --no-save
>>>>>>> 0e0a541 (Team access control API — full MVP with Railway deploy prep)

COPY --from=builder /app/dist ./dist

# Railway injects PORT; default matches local Docker runs
ENV PORT=3000
EXPOSE 3000

CMD ["sh", "-c", "npx prisma migrate deploy && node dist/index.js"]
