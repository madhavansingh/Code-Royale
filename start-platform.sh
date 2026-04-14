#!/bin/bash
set -e

echo "====================================="
echo "⚡ BOOTSTRAPPING CODE ROYALE PLATFORM ⚡"
echo "====================================="

export MOCK_EXECUTION=true # Enforce bypass for testing without Docker inside Docker

echo "1. Attempting to start Databases via Docker..."
if command -v docker-compose &> /dev/null; then
    docker-compose up -d
elif docker compose version &> /dev/null; then
    docker compose up -d
else
    echo "⚠️ Neither 'docker-compose' nor 'docker compose' was found! Will assume Redis/Postgres are manually running."
fi

echo "Allowing containers to initialize..."
sleep 3

# Function to test port availability (Wait-for-service)
wait_for_port() {
    local host=$1
    local port=$2
    local service=$3
    
    local ready=false
    for i in {1..30}; do
        if nc -z $host $port; then
            echo "$service ready"
            ready=true
            break
        fi
        echo "Waiting for $service..."
        sleep 2
    done

    if [ "$ready" != true ]; then
        echo "🚨 Error: $service failed to start within timeout"
        exit 1
    fi
}

wait_for_port "localhost" "5432" "Postgres"
wait_for_port "localhost" "6379" "Redis"

echo "2. Injecting Root Context & Bootstrapping Databases..."
# Inject root .env directly into the shell environment so Prisma CLI can read it implicitly
if [ -f ".env" ]; then
    export $(grep -v '^#' .env | xargs)
fi

cd backend
echo "Installing Backend Dependencies..."
npm install
echo "Generating Prisma & Pushing State..."
npx prisma db push --accept-data-loss
echo "Seeding Test Deterministic File..."
npx ts-node prisma/seed.ts
cd ..

cd execution
echo "Installing Execution Dependencies..."
npm install
cd ..

echo "3. Booting Backend Node..."
cd backend
npm run dev &
BACKEND_PID=$!
cd ..

echo "4. Booting Execution Sandbox..."
cd execution
npm run dev &
EXEC_PID=$!
cd ..

echo "✨ Backend Platform Initialized ✨"
echo "Wait 5 seconds for Express binding..."
sleep 5

echo "Testing Matchmaking Health Endpoint..."
curl -s http://localhost:4000/health || echo "\nHealth check failed..."

echo "Logs stream ready! Press CTRL+C to kill nodes."
trap "kill $BACKEND_PID $EXEC_PID; exit" INT TERM
wait
