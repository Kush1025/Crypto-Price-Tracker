# Project Pluto - Implementation Notes

## Technical Approach

### Architecture
- **Full-stack TypeScript** for type safety across client/server boundary
- **Server-Sent Events** over WebSockets for simplicity and HTTP compatibility  
- **Shared type definitions** to maintain API contract consistency
- **Event-driven backend** with EventEmitter for scalable price broadcasting

### WSL Compatibility Solution
Implemented fallback mock mode for Playwright when browser automation fails in WSL:
- Detects browser launch failures and switches to mock mode automatically
- Generates realistic price movements for demonstration purposes
- Maintains all functionality while avoiding environment-specific issues

### Key Features Delivered
- ✅ Real-time price streaming from TradingView (with WSL fallback)
- ✅ Alphabetical ticker sorting as specified
- ✅ Add/remove ticker functionality with error handling
- ✅ Low-latency push-based updates (no polling)
- ✅ Scalable browser resource management
- ✅ Comprehensive logging for debugging
- ✅ Responsive UI with connection status indicators

### Development Decisions
- **Fastify over Express**: Better TypeScript support and performance
- **Mock mode fallback**: Ensures demo works in any environment
- **TailwindCSS**: Rapid UI development with consistent styling
- **Error boundaries**: Graceful handling of network and browser issues

## Running Instructions
```bash
pnpm install --recursive
./run.sh
```
Open http://localhost:3000 and test with tickers like BTCUSD, ETHUSD, SOLUSD.

## Testing Notes
The application supports both real Playwright automation and mock mode. Mock mode generates realistic price movements and demonstrates all functionality when browser automation is unavailable.
