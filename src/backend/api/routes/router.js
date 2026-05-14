const { ethers } = require('ethers');

const ROUTER_ABI = [
  'function getAmountsOut(uint256 amountIn, address[] calldata path) external view returns (uint256[] memory amounts)',
  'function getAmountsIn(uint256 amountOut, address[] calldata path) external view returns (uint256[] memory amounts)'
];

const ROUTER_ADDRESS = process.env.AMM_ROUTER_ADDRESS;

async function routerRoutes(fastify) {
  const { ethersProvider } = fastify;
  const router = new ethers.Contract(ROUTER_ADDRESS, ROUTER_ABI, ethersProvider);

  fastify.get('/amounts-out', async (request, reply) => {
    const { amountIn, path } = request.query;
    if (!amountIn || !path) {
      return reply.status(400).send({ error: 'Missing amountIn or path' });
    }

    try {
      const tokenPath = path.split(',');
      const amounts = await router.getAmountsOut(amountIn, tokenPath);
      return { amounts: amounts.map(a => a.toString()) };
    } catch (error) {
      return reply.status(500).send({ error: 'Failed to fetch amounts out', details: error.message });
    }
  });

  fastify.get('/amounts-in', async (request, reply) => {
    const { amountOut, path } = request.query;
    if (!amountOut || !path) {
      return reply.status(400).send({ error: 'Missing amountOut or path' });
    }

    try {
      const tokenPath = path.split(',');
      const amounts = await router.getAmountsIn(amountOut, tokenPath);
      return { amounts: amounts.map(a => a.toString()) };
    } catch (error) {
      return reply.status(500).send({ error: 'Failed to fetch amounts in', details: error.message });
    }
  });
}

module.exports = routerRoutes;
