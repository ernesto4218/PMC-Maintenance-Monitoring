
# ==========================================
# BUILD STAGE
# ==========================================
FROM node:22-alpine AS build

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .

# Build-time placeholder.
# This is NOT the actual production database.
ARG DATABASE_URL="mysql://build:build-placeholder@127.0.0.1:3306/maintenance"
ENV DATABASE_URL=$DATABASE_URL

RUN npm run build

# Remove development dependencies
RUN npm prune --omit=dev


# ==========================================
# PRODUCTION STAGE
# ==========================================
FROM node:22-alpine AS production

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000

COPY --from=build /app/build ./build
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/drizzle ./drizzle
COPY --from=build /app/migrate.mjs ./
COPY package.json ./

RUN mkdir -p /app/uploads

EXPOSE 3000

CMD ["sh", "-c", "node migrate.mjs && node build"]