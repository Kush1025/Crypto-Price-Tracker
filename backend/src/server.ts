import { fastify } from 'fastify';
import cors from '@fastify/cors';
import { PriceService } from './price-service.js';
import type { 
  PriceUpdate, 
  AddTickerRequest, 
  AddTickerResponse,
  RemoveTickerRequest,
  RemoveTickerResponse 
} from './shared.js';

const priceService = new PriceService();

async function startServer() {
  const server = fastify({
    logger: true,
    http2: false,
  });

  // Enable CORS for frontend
  await server.register(cors, {
    origin: ['http://localhost:3000', 'http://127.0.0.1:3000'],
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true
  });

  // Health check endpoint
  server.get('/api/health', async (request, reply) => {
    return { status: 'ok', timestamp: Date.now() };
  });

  // Price streaming endpoint
  server.get('/api/stream-prices', async (request, reply) => {
    reply.raw.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Content-Type',
    });

    console.log('Client connected to price stream');

    const handlePriceUpdate = (update: PriceUpdate) => {
      const data = JSON.stringify(update);
      reply.raw.write(`data: ${data}\n\n`);
    };

    priceService.on('priceUpdate', handlePriceUpdate);

    // Handle client disconnect
    request.raw.on('close', () => {
      console.log('Client disconnected from price stream');
      priceService.off('priceUpdate', handlePriceUpdate);
    });

    // Keep connection alive
    const keepAlive = setInterval(() => {
      reply.raw.write(': heartbeat\n\n');
    }, 30000);

    request.raw.on('close', () => {
      clearInterval(keepAlive);
    });
  });

  // Add ticker endpoint
  server.post<{ Body: AddTickerRequest }>('/api/add-ticker', async (request, reply) => {
    const { ticker } = request.body;
    console.log(`Adding ticker request: ${ticker}`);
    
    const result = await priceService.addTicker(ticker.toUpperCase());
    
    const response: AddTickerResponse = {
      success: result.success,
      message: result.message
    };
    
    return response;
  });

  // Remove ticker endpoint
  server.post<{ Body: RemoveTickerRequest }>('/api/remove-ticker', async (request, reply) => {
    const { ticker } = request.body;
    console.log(`Removing ticker request: ${ticker}`);
    
    const result = await priceService.removeTicker(ticker.toUpperCase());
    
    const response: RemoveTickerResponse = {
      success: result.success,
      message: result.message
    };
    
    return response;
  });

  // Try to initialize price service with better error handling
  try {
    console.log('Attempting to initialize Playwright...');
    await priceService.initialize();
    console.log('Playwright initialized successfully!');
  } catch (error) {
    console.error('Failed to initialize Playwright:', error.message);
    console.log('\n🚨 WSL Playwright Issue Detected');
    console.log('This is likely due to WSL environment limitations.');
    console.log('\nTo fix this, try one of these options:');
    console.log('1. Install GUI dependencies: sudo apt-get update && sudo apt-get install -y libgtk-3-0 libgbm-dev libasound2-dev');
    console.log('2. Or run this in Windows PowerShell instead of WSL');
    console.log('3. Or use Docker for consistent environment\n');
    console.log('🔄 Server will continue running without Playwright automation');
    console.log('   (You can still test the frontend/backend communication)\n');
  }

  // Graceful shutdown
  const gracefulShutdown = async () => {
    console.log('Shutting down server...');
    await priceService.cleanup();
    await server.close();
    process.exit(0);
  };

  process.on('SIGINT', gracefulShutdown);
  process.on('SIGTERM', gracefulShutdown);

  try {
    const port = 8080;
    await server.listen({ port, host: '0.0.0.0' });
    console.log(`✅ Server running at http://localhost:${port}`);
    console.log(`🌐 Frontend should connect at: http://localhost:3000`);
  } catch (err) {
    console.error('Error starting server:', err);
    process.exit(1);
  }
}

startServer();
