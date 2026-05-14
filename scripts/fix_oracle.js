const { ethers } = require('hardhat');
const AssetPoolAddress = require('../src/frontend/contracts/AssetPool-address.json');
const AssetPoolABI = require('../src/frontend/contracts/AssetPool.json');
const WETHAddress = require('../src/frontend/contracts/WETH-address.json');
const AMMRouterAddress = require('../src/frontend/contracts/AMMRouter-address.json');

async function main() {
  const [deployer] = await ethers.getSigners();
  console.log("Using account:", deployer.address);

  // 1. Deploy PriceOracle
  console.log("Deploying new PriceOracle...");
  const PriceOracle = await ethers.getContractFactory("PriceOracle");
  const priceOracle = await PriceOracle.deploy(AMMRouterAddress.address, WETHAddress.address);
  await priceOracle.waitForDeployment();
  console.log("PriceOracle deployed to:", await priceOracle.getAddress());

  // 2. Set Oracle in AssetPool
  const assetPool = new ethers.Contract(AssetPoolAddress.address, AssetPoolABI.abi, deployer);
  console.log("Setting new Oracle in AssetPool...");
  const tx = await assetPool.setPriceOracle(await priceOracle.getAddress());
  await tx.wait();
  console.log("Oracle updated in AssetPool.");

  // 3. Update .env and frontend json (I'll do this manually via tool)
  console.log("Please update PRICE_ORACLE_ADDRESS in .env and PriceOracle-address.json");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
