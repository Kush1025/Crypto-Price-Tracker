#!/bin/bash

# Make sure the script is executable
chmod +x "$0"

echo "🚀 Starting Project Pluto..."

# Check if pnpm is available
if ! command -v pnpm &> /dev/null; then
    echo "❌ pnpm is not installed. Please install pnpm first: npm install -g pnpm"
    exit 1
fi

# Create shared directory and types
echo "📁 Creating shared types..."
mkdir -p shared
cat > shared/types.ts << 'EOF'
// Shared types for the application
export interface PriceUpdate {
  ticker: string;
  price: string;
  timestamp: number;
}

export interface AddTickerRequest {
  ticker: string;
}

export interface AddTickerResponse {
  success: boolean;
  message: string;
}

export interface RemoveTickerRequest {
  ticker: string;
}

export interface RemoveTickerResponse {
  success: boolean;
  message: string;
}

export interface StreamPricesRequest {}
EOF

# Copy types to both backend and frontend
mkdir -p backend/src/shared frontend/src/shared
cp shared/types.ts backend/src/shared.ts
cp shared/types.ts frontend/src/shared.ts

# Install dependencies if needed
echo "📦 Checking dependencies..."
pnpm install --recursive

# Install Playwright browsers with error handling
echo "🎭 Installing Playwright browsers..."
cd backend
if ! pnpm exec playwright install chromium --no-deps 2>/dev/null; then
    echo "⚠️  Playwright browser install failed, but continuing..."
    echo "   You may need to run 'pnpm exec playwright install chromium' manually"
fi
cd ..

# Function to cleanup processes on exit
cleanup() {
    echo "🛑 Shutting down servers..."
    jobs -p | xargs -r kill 2>/dev/null
    exit 0
}

# Set trap to cleanup on script termination
trap cleanup SIGINT SIGTERM EXIT

# Start backend server
echo "🔧 Starting backend server..."
cd backend && pnpm run dev &
BACKEND_PID=$!
cd ../Project Pluto

# Wait for backend to start
echo "⏳ Waiting for backend to initialize..."
sleep 5

# Start frontend server
echo "🎨 Starting frontend server..."
cd frontend && pnpm run dev &
FRONTEND_PID=$!
cd ..

# Wait for servers to be ready
echo "⏳ Waiting for servers to be ready..."
sleep 3

echo "✅ Both servers started!"
echo "🌐 Frontend: http://localhost:3000"
echo "🔧 Backend: http://localhost:8080"
echo "📝 Press Ctrl+C to stop all servers"
echo ""
echo "🎯 You can now:"
echo "   1. Open http://localhost:3000 in your browser"
echo "   2. Add crypto tickers like BTCUSD, ETHUSD, SOLUSD"
echo "   3. Watch real-time price updates"
echo "   4. See Playwright browser automation in action"

# Wait for background processes
wait
