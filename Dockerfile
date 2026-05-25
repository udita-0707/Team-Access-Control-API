# ---- Build stage ----
FROM node:22-alpine AS builder

WORKDIR /app

# argon2 and prisma engines need native build tooling
RUN apk add --no-cache python3 make g++

COPY package.json package-lock.json ./
COPY prisma ./prisma
COPY prisma.config.ts ./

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

# Production deps only; prisma CLI is required for `migrate deploy` at container boot
RUN npm ci --omit=dev \
  && npm install prisma@7.8.0 --no-save

COPY --from=builder /app/dist ./dist

# Railway injects PORT; default matches local Docker runs
ENV PORT=3000
EXPOSE 3000

CMD ["sh", "-c", "npx prisma migrate deploy && node dist/index.js"]
