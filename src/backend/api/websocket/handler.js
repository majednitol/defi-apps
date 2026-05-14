async function websocketHandler(fastify) {
  const { redis } = fastify;

  // We need a separate redis client for subscription
  const subRedis = redis.duplicate();
  subRedis.on('error', () => {}); // Suppress errors if Redis is down
  
  // ioredis connects automatically unless lazyConnect is true
  // In mock environment, connect is a no-op
  if (typeof subRedis.connect === 'function' && subRedis.status === 'wait') {
    await subRedis.connect().catch(() => {}); 
  }

  console.log('Subscribing to updates:reserves...');
  
  subRedis.subscribe('updates:reserves', (err, count) => {
    if (err) console.error('Failed to subscribe:', err.message);
  });

  subRedis.on('message', (channel, message) => {
    if (channel === 'updates:reserves') {
      const data = JSON.parse(message);
      // Broadcast to all connected websocket clients
      fastify.websocketServer.clients.forEach(client => {
        if (client.readyState === 1) { // Open
          client.send(JSON.stringify({
            type: 'RESERVES_UPDATE',
            data
          }));
        }
      });
    }
  });

  fastify.get('/ws', { websocket: true }, (connection, req) => {
    console.log('New WebSocket client connected');
    
    connection.socket.on('message', message => {
      console.log('Received message from client:', message.toString());
    });

    connection.socket.on('close', () => {
      console.log('WebSocket client disconnected');
    });
  });
}

module.exports = websocketHandler;
