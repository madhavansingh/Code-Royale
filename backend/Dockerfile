# Build Stage
FROM node:20-alpine AS builder

WORKDIR /usr/src/app
COPY package*.json ./
RUN npm ci

COPY . .
# We would compile TS to JS here if it wasn't ts-node for MVP
RUN npx prisma generate

# Production Stage
FROM node:20-alpine

WORKDIR /usr/src/app
COPY --from=builder /usr/src/app/node_modules ./node_modules
COPY --from=builder /usr/src/app/package*.json ./
COPY --from=builder /usr/src/app/prisma ./prisma
COPY --from=builder /usr/src/app/src ./src

ENV NODE_ENV=production
EXPOSE 4000

CMD ["npx", "ts-node", "src/index.ts"]
