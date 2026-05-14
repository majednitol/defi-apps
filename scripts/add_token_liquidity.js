const { ethers } = require('hardhat');
const AMMRouterAddress = require('../src/frontend/contracts/AMMRouter-address.json');
const AMMRouterABI = require('../src/frontend/contracts/AMMRouter.json');
const WETHAddress = require('../src/frontend/contracts/WETH-address.json');
const WETHABI = require('../src/frontend/contracts/WETH.json');
const SDFTAddress = require('../src/frontend/contracts/SimpleDeFiToken-address.json');
const FooTokenAddress = require('../src/frontend/contracts/FooToken-address.json');
const BarTokenAddress = require('../src/frontend/contracts/BarToken-address.json');
const ERC20ABI = ["function approve(address,uint256) public returns (bool)", "function balanceOf(address) view returns (uint256)"];

async function main() {
  const [deployer] = await ethers.getSigners();
  const router = new ethers.Contract(AMMRouterAddress.address, AMMRouterABI.abi, deployer);
  const weth = new ethers.Contract(WETHAddress.address, WETHABI.abi, deployer);

  const tokens = [
    { name: "SDFT", address: SDFTAddress.address },
    { name: "FOO", address: FooTokenAddress.address },
    { name: "BAR", address: BarTokenAddress.address }
  ];

  const amountToken = ethers.parseEther("1000");
  const amountETH = ethers.parseEther("0.1");

  for (const tokenInfo of tokens) {
    console.log(`Adding liquidity for ${tokenInfo.name}/WETH...`);
    const token = new ethers.Contract(tokenInfo.address, ERC20ABI, deployer);
    
    try {
      // 1. Approve router
      console.log(`Approving ${tokenInfo.name}...`);
      await (await token.approve(AMMRouterAddress.address, amountToken)).wait();
      
      // 2. Add liquidity
      console.log(`Adding liquidity...`);
      const tx = await router.addLiquidityETH(
        tokenInfo.address,
        amountToken,
        0,
        0,
        deployer.address,
        Math.floor(Date.now() / 1000) + 600,
        { value: amountETH }
      );
      await tx.wait();
      console.log(`Liquidity added for ${tokenInfo.name}/WETH.`);
    } catch (e) {
      console.error(`Error with ${tokenInfo.name}:`, e.message);
    }
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
