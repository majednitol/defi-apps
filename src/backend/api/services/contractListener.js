const { ethers } = require('ethers');
const FactoryAddress = require('../../../frontend/contracts/PairFactory-address.json');
const FactoryABI = require('../../../frontend/contracts/PairFactory.json');


// Simplified ABI for token pairs
const MINIMAL_PAIR_ABI = [
  'event Sync(uint112 reserveA, uint112 reserveB)',
  'function getReserves() external view returns (uint112 _reserveA, uint112 _reserveB, uint32 _blockTimestampLast)'
];

async function startListener(fastify) {
  const { redis, ethersProvider } = fastify;
  console.log('Starting contract event listener...');

  try {
    const factory = new ethers.Contract(FactoryAddress.address, FactoryABI.abi, ethersProvider);

    // 1. Listen for new pairs
    factory.on('PairCreated', async (token0, token1, pairAddress, pairIndex) => {
      console.log(`New pair detected: ${pairAddress}`);
      await redis.del('pools:amm'); // Invalidate AMM pools list
      setupPairListener(pairAddress, fastify);
    });

    // 2. Setup listeners for existing pairs
    const allPairsLength = await factory.allPairsLength();
    for (let i = 0; i < Number(allPairsLength); i++) {
      const pairAddress = await factory.allPairs(i);
      setupPairListener(pairAddress, fastify);
    }

  } catch (error) {
    console.error('Error in contract listener:', error);
  }
}

async function setupPairListener(pairAddress, fastify) {
  const { redis, ethersProvider } = fastify;
  const pairContract = new ethers.Contract(pairAddress, MINIMAL_PAIR_ABI, ethersProvider);

  pairContract.on('Sync', async (reserveA, reserveB) => {
    console.log(`Sync event for pair ${pairAddress}: ${reserveA}, ${reserveB}`);
    
    // Update Redis cache for this pair's reserves
    const cacheKey = `reserves:${pairAddress.toLowerCase()}`;
    await redis.set(cacheKey, JSON.stringify({
      reserve0: reserveA.toString(),
      reserve1: reserveB.toString(),
      timestamp: Date.now()
    }));

    // Publish to Redis Pub/Sub for WebSockets
    await redis.publish('updates:reserves', JSON.stringify({
      pairAddress,
      reserve0: reserveA.toString(),
      reserve1: reserveB.toString()
    }));
  });
}

module.exports = { startListener };
