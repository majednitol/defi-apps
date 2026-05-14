const { ethers } = require('ethers');

const MANAGER_ABI = [
  'function getAllStakingPools() public view returns (address[])'
];

const POOL_ABI = [
  'function stakedToken() view returns (address)',
  'function rewardToken() view returns (address)',
  'function rewardPerBlock() view returns (uint256)',
  'function rewardStartBlock() view returns (uint256)',
  'function rewardEndBlock() view returns (uint256)',
  'function stakedTokenSupply() view returns (uint256)',
  'function userInfo(address) view returns (uint256 amount, uint256 rewardDebt)',
  'function getPendingReward(address) view returns (uint256)'
];

const STAKING_ADDRESS = process.env.STAKING_MANAGER_ADDRESS;

async function stakingRoutes(fastify) {
  const { ethersProvider } = fastify;
  const manager = new ethers.Contract(STAKING_ADDRESS, MANAGER_ABI, ethersProvider);

  fastify.get('/pools', async (request, reply) => {
    try {
      const poolAddresses = await manager.getAllStakingPools();
      const pools = [];
      
      for (const addr of poolAddresses) {
        const pool = new ethers.Contract(addr, POOL_ABI, ethersProvider);
        const [stakedToken, rewardToken, rewardPerBlock, start, end, supply] = await Promise.all([
          pool.stakedToken(),
          pool.rewardToken(),
          pool.rewardPerBlock(),
          pool.rewardStartBlock(),
          pool.rewardEndBlock(),
          pool.stakedTokenSupply()
        ]);

        pools.push({
          address: addr,
          stakedToken,
          rewardToken,
          rewardPerBlock: rewardPerBlock.toString(),
          rewardStartBlock: start.toString(),
          rewardEndBlock: end.toString(),
          stakedTokenSupply: supply.toString()
        });
      }
      return pools;
    } catch (error) {
      return reply.status(500).send({ error: 'Failed to fetch staking pools', details: error.message });
    }
  });

  fastify.get('/user/:address', async (request, reply) => {
    const { address } = request.params;
    try {
      const poolAddresses = await manager.getAllStakingPools();
      const positions = [];

      for (const addr of poolAddresses) {
        const pool = new ethers.Contract(addr, POOL_ABI, ethersProvider);
        const [info, pending] = await Promise.all([
          pool.userInfo(address),
          pool.getPendingReward(address)
        ]);

        if (info.amount > 0) {
          positions.push({
            poolAddress: addr,
            amount: info.amount.toString(),
            rewardDebt: info.rewardDebt.toString(),
            pendingReward: pending.toString()
          });
        }
      }
      return positions;
    } catch (error) {
      return reply.status(500).send({ error: 'Failed to fetch user positions', details: error.message });
    }
  });
}

module.exports = stakingRoutes;
