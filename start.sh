#!/bin/bash

echo "============================================"
echo "  AI Equipment Rental Platform - Starter"
echo "============================================"
echo ""

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

# Load .env
if [ -f .env ]; then
  export $(grep -v '^#' .env | xargs)
  echo -e "${GREEN}✓ Environment variables loaded${NC}"
else
  echo -e "${RED}✗ .env file not found! Please create one.${NC}"
  exit 1
fi

BACKEND_PORT=${BACKEND_PORT:-3001}
FRONTEND_PORT=${FRONTEND_PORT:-3000}

# Function to kill processes on ports
cleanup_ports() {
  echo -e "${YELLOW}→ Cleaning up ports $BACKEND_PORT and $FRONTEND_PORT...${NC}"

  # Kill processes on backend port
  lsof -ti:$BACKEND_PORT 2>/dev/null | while read pid; do
    echo -e "  Killing process $pid on port $BACKEND_PORT"
    kill -9 $pid 2>/dev/null
  done

  # Kill processes on frontend port
  lsof -ti:$FRONTEND_PORT 2>/dev/null | while read pid; do
    echo -e "  Killing process $pid on port $FRONTEND_PORT"
    kill -9 $pid 2>/dev/null
  done

  sleep 1
  echo -e "${GREEN}✓ Ports cleaned${NC}"
}

# Cleanup function for script exit
cleanup() {
  echo ""
  echo -e "${YELLOW}→ Shutting down...${NC}"

  # Kill background processes
  if [ ! -z "$BACKEND_PID" ]; then
    kill $BACKEND_PID 2>/dev/null
  fi
  if [ ! -z "$FRONTEND_PID" ]; then
    kill $FRONTEND_PID 2>/dev/null
  fi

  cleanup_ports
  echo -e "${GREEN}✓ Shutdown complete${NC}"
  exit 0
}

trap cleanup SIGINT SIGTERM

# Clean ports first
cleanup_ports

# Check PostgreSQL
echo -e "${YELLOW}→ Checking PostgreSQL...${NC}"
if command -v pg_isready &> /dev/null; then
  if pg_isready -q; then
    echo -e "${GREEN}✓ PostgreSQL is running${NC}"
  else
    echo -e "${YELLOW}→ Starting PostgreSQL...${NC}"
    if command -v brew &> /dev/null; then
      brew services start postgresql@14 2>/dev/null || brew services start postgresql 2>/dev/null
    fi
    sleep 2
  fi
else
  echo -e "${YELLOW}⚠ pg_isready not found, assuming PostgreSQL is running${NC}"
fi

# Create database if it doesn't exist
echo -e "${YELLOW}→ Setting up database...${NC}"
DB_NAME=$(echo $DATABASE_URL | sed 's/.*\///')
createdb $DB_NAME 2>/dev/null
if [ $? -eq 0 ]; then
  echo -e "${GREEN}✓ Database '$DB_NAME' created${NC}"
else
  echo -e "${GREEN}✓ Database '$DB_NAME' already exists${NC}"
fi

# Install backend dependencies
echo -e "${YELLOW}→ Installing backend dependencies...${NC}"
cd backend
npm install --silent 2>&1 | tail -1
echo -e "${GREEN}✓ Backend dependencies installed${NC}"

# Seed database
echo -e "${YELLOW}→ Seeding database...${NC}"
node seed.js
echo -e "${GREEN}✓ Database seeded${NC}"

# Start backend with nodemon for hot reload
echo -e "${YELLOW}→ Starting backend on port $BACKEND_PORT...${NC}"
npx nodemon server.js &
BACKEND_PID=$!
echo -e "${GREEN}✓ Backend started (PID: $BACKEND_PID)${NC}"
cd ..

# Install frontend dependencies
echo -e "${YELLOW}→ Installing frontend dependencies...${NC}"
cd frontend
npm install --silent 2>&1 | tail -1
echo -e "${GREEN}✓ Frontend dependencies installed${NC}"

# Start frontend with Vite (hot reload built-in)
echo -e "${YELLOW}→ Starting frontend on port $FRONTEND_PORT...${NC}"
npx vite --port $FRONTEND_PORT &
FRONTEND_PID=$!
echo -e "${GREEN}✓ Frontend started (PID: $FRONTEND_PID)${NC}"
cd ..

echo ""
echo -e "${GREEN}============================================${NC}"
echo -e "${GREEN}  Platform is running!${NC}"
echo -e "${GREEN}============================================${NC}"
echo -e "  Frontend: ${BLUE}http://localhost:$FRONTEND_PORT${NC}"
echo -e "  Backend:  ${BLUE}http://localhost:$BACKEND_PORT${NC}"
echo ""
echo -e "  ${YELLOW}Demo Login:${NC}"
echo -e "  Email:    demo@rental.com"
echo -e "  Password: password123"
echo ""
echo -e "  Press ${RED}Ctrl+C${NC} to stop all services"
echo -e "${GREEN}============================================${NC}"
echo ""

# Wait for background processes
wait
