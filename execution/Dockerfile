# Build Stage
FROM node:20-alpine AS builder

WORKDIR /usr/src/app
COPY package*.json ./
RUN npm ci

COPY . .

# Production Stage
FROM node:20-alpine

# The BullMQ Worker needs the Docker CLI installed so it can spawn `docker run` sandboxes!
RUN apk add --no-cache docker-cli

WORKDIR /usr/src/app
COPY --from=builder /usr/src/app/node_modules ./node_modules
COPY --from=builder /usr/src/app/package*.json ./
COPY --from=builder /usr/src/app/src ./src

ENV NODE_ENV=production

# Worker has no EXPOSE directive since it runs headless connecting to Redis
CMD ["npx", "ts-node", "src/index.ts"]
