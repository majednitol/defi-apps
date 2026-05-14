const SafeApiKit = require('@safe-global/api-kit').default;
const { ethers } = require('ethers');

const SAFE_ADDRESS = process.env.SAFE_ADDRESS;

async function treasuryRoutes(fastify) {
  const { ethersProvider } = fastify;
  
  // Initialize API Kit for Sepolia
  const apiKit = new SafeApiKit({
    chainId: 11155111,
    txServiceUrl: 'https://safe-transaction-sepolia.safe.global',
    apiKey: 'dummy_key'
  });

  // Simple memory cache to prevent rate limiting
  const cache = new Map();
  const CACHE_TTL = 5000; // 5 seconds

  const getCached = async (key, fetchFn) => {
    const cached = cache.get(key);
    if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
      return cached.data;
    }
    const data = await fetchFn();
    cache.set(key, { data, timestamp: Date.now() });
    return data;
  };

  fastify.get('/info', async (request, reply) => {
    if (!SAFE_ADDRESS) return reply.status(404).send({ error: 'Safe address not configured' });
    
    try {
      const info = await getCached('info', async () => {
        const safeUrl = `https://safe-transaction-sepolia.safe.global/api/v1/safes/${SAFE_ADDRESS}/`;
        const [safeRes, balance] = await Promise.all([
          fetch(safeUrl),
          ethersProvider.getBalance(SAFE_ADDRESS)
        ]);
        
        if (!safeRes.ok) {
          throw new Error(`Safe Service returned ${safeRes.status}`);
        }
        
        const safeInfo = await safeRes.json();
        return {
          address: SAFE_ADDRESS,
          owners: safeInfo.owners || [],
          threshold: safeInfo.threshold || 0,
          balance: (balance || 0n).toString(),
          version: safeInfo.version || 'unknown'
        };
      });
      
      return info;
    } catch (error) {
      console.error('Error fetching Safe info:', error);
      reply.status(500).send({ error: 'Failed to fetch Safe info', details: error.message });
    }
  });

  fastify.get('/proposals', async (request, reply) => {
    if (!SAFE_ADDRESS) return reply.status(404).send({ error: 'Safe address not configured' });

    try {
      const proposals = await getCached('proposals', async () => {
        const proposalsUrl = `https://safe-transaction-sepolia.safe.global/api/v1/safes/${SAFE_ADDRESS}/multisig-transactions/`;
        const res = await fetch(proposalsUrl);
        
        if (!res.ok) {
          throw new Error(`Safe Service returned ${res.status}`);
        }
        
        const multisigTransactions = await res.json();
        const results = multisigTransactions.results || [];
        
        return results.map(tx => ({
          hash: tx.safeTxHash,
          to: tx.to,
          value: tx.value || '0',
          data: tx.data,
          isExecuted: tx.isExecuted,
          confirmations: tx.confirmations ? tx.confirmations.length : 0,
          requiredConfirmations: tx.confirmationsRequired,
          submissionDate: tx.submissionDate,
          executionDate: tx.executionDate
        }));
      });
      
      return proposals;
    } catch (error) {
      console.error('DETAILED Error fetching proposals:', error);
      reply.status(500).send({ error: 'Failed to fetch proposals', details: error.message });
    }
  });
}

module.exports = treasuryRoutes;
