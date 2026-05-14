const fastify = require('fastify')({ logger: true });
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../../.env') });

// Register Plugins
fastify.register(require('@fastify/cors'), {
  origin: true // In production, specify your frontend origin
});

fastify.register(require('@fastify/redis'), {
  host: process.env.REDIS_HOST || '127.0.0.1',
  port: process.env.REDIS_PORT || 6379,
}).after(err => {
  if (err) {
    console.warn('Redis connection failed. Using in-memory fallback.');
    const mockCache = new Map();
    const mockRedis = {
      get: async (key) => mockCache.get(key),
      set: async (key, val) => mockCache.set(key, val),
      del: async (key) => mockCache.delete(key),
      publish: async () => {},
      subscribe: async () => {}, // Added missing subscribe
      duplicate: () => mockRedis,
      status: 'ready',
      on: () => {}
    };
    
    // Force replace decoration if it exists or create new
    try {
      fastify.decorate('redis', mockRedis);
    } catch (e) {
      // If already decorated, we might need to manually override or just accept it's there
      // Fastify doesn't like re-decorating. 
      // But we can try to use a different name or just update the object if possible.
      fastify.redis = mockRedis; 
    }
  }
});

fastify.register(require('@fastify/websocket'));

// Global Ethers Provider
const { ethers } = require('ethers');
const provider = new ethers.JsonRpcProvider(process.env.API_URL || 'http://127.0.0.1:8545');

fastify.decorate('ethersProvider', provider);

// Register Routes
fastify.register(require('./routes/pools'), { prefix: '/api/pools' });
fastify.register(require('./routes/tokens'), { prefix: '/api/tokens' });
fastify.register(require('./routes/router'), { prefix: '/api/router' });
fastify.register(require('./routes/staking'), { prefix: '/api/staking' });
fastify.register(require('./routes/lending'), { prefix: '/api/lending' });
fastify.register(require('./routes/treasury'), { prefix: '/api/treasury' });

// Register WebSocket Handler
fastify.register(require('./websocket/handler'));

// Health Check
fastify.get('/health', async (request, reply) => {
  return { status: 'ok', timestamp: new Date().toISOString() };
});

// Start Server
const start = async () => {
  try {
    const port = process.env.API_PORT || 3001;
    await fastify.listen({ port, host: '0.0.0.0' });
    console.log(`Server listening on ${fastify.server.address().port}`);
    
    // Start Contract Listener
    const { startListener } = require('./services/contractListener');
    startListener(fastify);
    
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};

start();
