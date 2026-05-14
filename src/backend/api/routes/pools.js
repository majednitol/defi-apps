const FactoryABI = require('../../../frontend/contracts/PairFactory.json');
// Simplified ABI for token pairs
const MINIMAL_PAIR_ABI = [
  'function tokenA() external view returns (address)',
  'function tokenB() external view returns (address)',
  'function getReserves() external view returns (uint112 _reserveA, uint112 _reserveB, uint32 _blockTimestampLast)',
  'function sync() external'
];
const { ethers } = require('ethers');

async function poolRoutes(fastify) {
  const { redis, ethersProvider } = fastify;

  // GET /api/pools/amm
  fastify.get('/amm', async (request, reply) => {
    const cacheKey = 'pools:amm';
    
    // Try cache first
    const cached = await redis.get(cacheKey);
    if (cached) {
      return JSON.parse(cached);
    }

    try {
      const factory = new ethers.Contract(process.env.PAIR_FACTORY_ADDRESS, FactoryABI.abi, ethersProvider);
      const allPairsLength = await factory.allPairsLength();
      const pools = [];

      for (let i = 0; i < Number(allPairsLength); i++) {
        const pairAddress = await factory.allPairs(i);
        const pairContract = new ethers.Contract(pairAddress, MINIMAL_PAIR_ABI, ethersProvider);
        
        const [token0, token1, reserves] = await Promise.all([
          pairContract.tokenA(),
          pairContract.tokenB(),
          pairContract.getReserves()
        ]);
        
        pools.push({
          address: pairAddress,
          token0,
          token1,
          reserve0: reserves._reserveA.toString(),
          reserve1: reserves._reserveB.toString()
        });
      }

      // Cache for 60 seconds
      await redis.set(cacheKey, JSON.stringify(pools), 'EX', 60);
      return pools;

    } catch (error) {
      console.error('Error in /amm:', error);
      fastify.log.error(error);
      reply.status(500).send({ error: 'Failed to fetch AMM pools', details: error.message });
    }
  });

  // GET /api/pools/reserves/:pair
  fastify.get('/reserves/:pair', async (request, reply) => {
    const { pair } = request.params;
    const cacheKey = `reserves:${pair.toLowerCase()}`;

    const cached = await redis.get(cacheKey);
    if (cached) {
      return JSON.parse(cached);
    }

    try {
      const pairContract = new ethers.Contract(pair, MINIMAL_PAIR_ABI, ethersProvider);
      const reserves = await pairContract.getReserves();
      
      const data = {
        reserve0: reserves._reserveA.toString(),
        reserve1: reserves._reserveB.toString(),
        timestamp: Date.now()
      };

      await redis.set(cacheKey, JSON.stringify(data), 'EX', 10); // Short cache for reserves
      return data;

    } catch (error) {
      reply.status(500).send({ error: 'Failed to fetch reserves' });
    }
  });
}

module.exports = poolRoutes;
