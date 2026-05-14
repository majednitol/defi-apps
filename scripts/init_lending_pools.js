const { ethers } = require('hardhat');
const AssetPoolAddress = require('../src/frontend/contracts/AssetPool-address.json');
const AssetPoolABI = require('../src/frontend/contracts/AssetPool.json');
const FooTokenAddress = require('../src/frontend/contracts/FooToken-address.json');
const BarTokenAddress = require('../src/frontend/contracts/BarToken-address.json');
const PoolConfigAddress = require('../src/frontend/contracts/PoolConfiguration-address.json');

async function main() {
  const [deployer] = await ethers.getSigners();
  console.log("Using account:", deployer.address);

  const assetPool = new ethers.Contract(AssetPoolAddress.address, AssetPoolABI.abi, deployer);

  const tokens = [
    { name: "FOO", address: FooTokenAddress.address },
    { name: "BAR", address: BarTokenAddress.address }
  ];

  for (const token of tokens) {
    console.log(`Checking pool for ${token.name}...`);
    try {
      const pool = await assetPool.getPool(token.address);
      if (pool.shareToken === ethers.ZeroAddress) {
        console.log(`Initializing pool for ${token.name}...`);
        const tx = await assetPool.initPool(token.address, PoolConfigAddress.address);
        await tx.wait();
        console.log(`Pool for ${token.name} initialized.`);
        
        console.log(`Activating pool for ${token.name}...`);
        const tx2 = await assetPool.setPoolStatus(token.address, 1); // 1 = ACTIVE
        await tx2.wait();
        console.log(`Pool for ${token.name} activated.`);
      } else {
        console.log(`Pool for ${token.name} already exists.`);
        if (Number(pool.status) === 0) {
           console.log(`Activating pool for ${token.name}...`);
           const tx = await assetPool.setPoolStatus(token.address, 1);
           await tx.wait();
        }
      }
    } catch (e) {
      console.error(`Error with ${token.name}:`, e.message);
    }
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
