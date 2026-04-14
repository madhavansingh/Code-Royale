# Code Royale - Production Deployment Guide 🚀

This document defines the deployment orchestration for scaling Code Royale's MVP into a production cluster environments.

## 1. Network Architecture Blueprint

Code Royale utilizes a distributed systems model divided into 4 primary sub-networks:
- **Client Facing (Edge)**: Next.js Frontend. Deployed on **Vercel**.
- **API Gateway**: Dedicated Node/Express cluster managing WebSockets & Auth bridging.
- **Worker Matrix**: The headless Execution instances consuming BullMQ queues running in isolated VMs.
- **Database Layer**: Managed PostgreSQL instance and clusterized Redis cluster (Pub/Sub + queues).

## 2. Secrets & Configurations (`.env.prod`)

Ensure you map these secrets structurally into your environments:
```bash
# Infrastructure
DATABASE_URL="postgresql://user:passwd@host:5432/coderoyale"
REDIS_HOST="redis-prod.internal.cloud"
REDIS_PORT=6379
REDIS_PASSWORD="highly_entropic_password"

# Identity & Security
JWT_SECRET="secure_production_jwt_signing_key_here"
INTERNAL_SECRET="bridge_auth_secret_for_worker"
API_INTERNAL_BRIDGE_URL="http://api-cluster.internal.cloud:4000/api/v1/internal/result"

# Toggles
MOCK_EXECUTION=false # ALWAYS ensure this is false in prod
```

## 3. Deployment Provider Recommendations

### Frontend (User Interface)
**Host**: Vercel
**Why**: Seamless Edge integration. Automatically detects the `Next.js` App Router mapping optimal SSR/SSG payload delivering low-latency interfaces instantly to the user globally. Provide `NEXT_PUBLIC_SOCKET_URL` pointing strictly towards your API load balancer.

### Backend + Execution Sandbox
**Host**: DigitalOcean Droplets or AWS EC2 instances natively supporting Docker Daemon tracking.
**Why**: BullMQ / Node processes require continuous asynchronous memory states. The execution worker specifically mounts the `-v /var/run/docker.sock` requiring full VM rights (`uid 0` fallback). Do NOT deploy the execution service to ephemeral serverless containers (like AWS Lambda) as the Cold-Boot logic destroys match queue latencies.

## 4. Deploying via `docker-compose.prod.yml`

A single unified cluster deployment can be spun up purely over SSH using the provided container blueprints.
1. SSH into the Virtual Machine.
2. Clone the core repository.
3. Drop the `.env.prod` into `.env`.
4. Boot the grid:
```bash
docker-compose -f docker-compose.prod.yml up -d --build
```
> **Note**: This will intelligently construct multi-stage `alpine` containers scaling down the disk footprint to ~200mb per microservice while instantiating all the Redis inter-container network bridging.
