const { ethers } = require('hardhat');
const AssetPoolAddress = require('../src/frontend/contracts/AssetPool-address.json');
const AssetPoolABI = require('../src/frontend/contracts/AssetPool.json');
const SDFTAddress = require('../src/frontend/contracts/SimpleDeFiToken-address.json');
const FooTokenAddress = require('../src/frontend/contracts/FooToken-address.json');
const BarTokenAddress = require('../src/frontend/contracts/BarToken-address.json');
const PoolConfigAddress = require('../src/frontend/contracts/PoolConfiguration-address.json');

async function main() {
  const [deployer] = await ethers.getSigners();
  const assetPool = new ethers.Contract(AssetPoolAddress.address, AssetPoolABI.abi, deployer);

  const tokens = [
    { name: "SDFT", address: SDFTAddress.address },
    { name: "FOO", address: FooTokenAddress.address },
    { name: "BAR", address: BarTokenAddress.address }
  ];

  for (const token of tokens) {
    console.log(`Processing ${token.name} (${token.address})...`);
    try {
      const pool = await assetPool.pools(token.address);
      if (pool.shareToken === ethers.ZeroAddress) {
        console.log(`Initializing pool for ${token.name}...`);
        const tx = await assetPool.initPool(token.address, PoolConfigAddress.address);
        await tx.wait();
        console.log(`Pool for ${token.name} initialized.`);
      } else {
        console.log(`Pool for ${token.name} already exists.`);
      }
      
      console.log(`Setting pool status to ACTIVE for ${token.name}...`);
      const tx2 = await assetPool.setPoolStatus(token.address, 1);
      await tx2.wait();
      console.log(`Pool for ${token.name} activated.`);
    } catch (e) {
      console.error(`Error with ${token.name}:`, e.message);
    }
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
