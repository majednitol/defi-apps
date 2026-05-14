const { ethers } = require('ethers');

const LENDING_ABI = [
  'function isAccountHealthy(address _account) view returns (bool)',
  'function getPriceInWETH(address token) view returns (uint256)',
  'function tokenList(uint256) view returns (address)',
  'function pools(address) view returns (uint8 status, address shareToken, address poolConfig, uint256 totalBorrows, uint256 totalBorrowShares, uint256 poolReserves, uint256 lastUpdateTimestamp)'
];

const LENDING_ADDRESS = process.env.ASSET_POOL_ADDRESS;

async function lendingRoutes(fastify) {
  const { ethersProvider } = fastify;
  const pool = new ethers.Contract(LENDING_ADDRESS, LENDING_ABI, ethersProvider);

  fastify.get('/pools', async (request, reply) => {
    try {
      const pools = [];
      // We don't have a direct length function exposed, so we'll try to fetch until it fails or use a reasonable limit
      for (let i = 0; i < 20; i++) {
        try {
          const tokenAddr = await pool.tokenList(i);
          const info = await pool.pools(tokenAddr);
          pools.push({
            token: tokenAddr,
            status: Number(info.status),
            shareToken: info.shareToken,
            totalBorrows: info.totalBorrows.toString(),
            poolReserves: info.poolReserves.toString()
          });
        } catch (e) {
          break; // End of list
        }
      }
      return JSON.parse(JSON.stringify(pools, (key, value) => 
        typeof value === 'bigint' ? value.toString() : value
      ));
    } catch (error) {
      return reply.status(500).send({ error: 'Failed to fetch lending pools', details: error.message });
    }
  });

  fastify.get('/health/:address', async (request, reply) => {
    const { address } = request.params;
    try {
      const isHealthy = await pool.isAccountHealthy(address);
      return { address, isHealthy };
    } catch (error) {
      return reply.status(500).send({ error: 'Failed to fetch account health', details: error.message });
    }
  });

  fastify.get('/price/:token', async (request, reply) => {
    const { token } = request.params;
    try {
      const price = await pool.getPriceInWETH(token);
      return { token, priceInWETH: price.toString() };
    } catch (error) {
      // Graceful fallback for PriceOracle reverts
      return { token, priceInWETH: "0", error: "Oracle data missing or reverted", details: error.message };
    }
  });
}

module.exports = lendingRoutes;
