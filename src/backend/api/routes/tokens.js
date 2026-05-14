const { ethers } = require('ethers');

const ERC20_ABI = [
  'function name() view returns (string)',
  'function symbol() view returns (string)',
  'function decimals() view returns (uint8)',
  'function totalSupply() view returns (uint256)',
  'function balanceOf(address) view returns (uint256)'
];

async function tokenRoutes(fastify) {
  const { redis, ethersProvider } = fastify;

  fastify.get('/:address', async (request, reply) => {
    const { address } = request.params;
    const cacheKey = `token:${address.toLowerCase()}`;

    const cached = await redis.get(cacheKey);
    if (cached) return JSON.parse(cached);

    try {
      const contract = new ethers.Contract(address, ERC20_ABI, ethersProvider);
      const [name, symbol, decimals, totalSupply] = await Promise.all([
        contract.name(),
        contract.symbol(),
        contract.decimals(),
        contract.totalSupply()
      ]);

      const data = { 
        address, 
        name, 
        symbol, 
        decimals: Number(decimals),
        totalSupply: totalSupply.toString()
      };
      await redis.set(cacheKey, JSON.stringify(data), 'EX', 3600); // Cache for 1 hour
      return data;
    } catch (error) {
      console.error('Error fetching token metadata:', error);
      reply.status(500).send({ error: 'Failed to fetch token metadata', details: error.message });
    }
  });

  fastify.get('/:address/balance/:user', async (request, reply) => {
    const { address, user } = request.params;
    try {
      const contract = new ethers.Contract(address, ERC20_ABI, ethersProvider);
      const balance = await contract.balanceOf(user);
      return { address, user, balance: balance.toString() };
    } catch (error) {
      reply.status(500).send({ error: 'Failed to fetch balance', details: error.message });
    }
  });
}

module.exports = tokenRoutes;
