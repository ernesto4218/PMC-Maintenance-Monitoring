FROM node:22-alpine AS build
WORKDIR /app

ARG DATABASE_URL=""
ARG ORIGIN=""
ARG BETTER_AUTH_SECRET=""

ENV DATABASE_URL=$DATABASE_URL \
    ORIGIN=$ORIGIN \
    BETTER_AUTH_SECRET=$BETTER_AUTH_SECRET

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build
RUN npm prune --omit=dev

FROM node:22-alpine
WORKDIR /app

COPY --from=build /app/build ./build
COPY --from=build /app/node_modules ./node_modules
COPY package.json ./

RUN mkdir -p /app/uploads

ENV NODE_ENV=production
ENV PORT=3000
EXPOSE 3000

CMD ["node", "build"]
