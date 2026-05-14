const { ethers } = require("hardhat");

async function main() {
  const poolAddress = "0x5f2d8bd8bA6a7977485905EB1A50EEc4d2aEfFD7";
  const sdftAddress = "0xe97466c75593f4f9ba53F077842dd725120344e4";
  
  const pool = await ethers.getContractAt("StakingPool", poolAddress);
  const sdft = await ethers.getContractAt("SimpleDeFiToken", sdftAddress);
  
  const [balance, rewardPerBlock, start, end, supply] = await Promise.all([
    sdft.balanceOf(poolAddress),
    pool.rewardPerBlock(),
    pool.rewardStartBlock(),
    pool.rewardEndBlock(),
    pool.stakedTokenSupply()
  ]);
  
  const currentBlock = await ethers.provider.getBlockNumber();
  
  console.log("Pool Address:", poolAddress);
  console.log("SDFT Balance:", ethers.formatEther(balance));
  console.log("Reward Per Block:", ethers.formatEther(rewardPerBlock));
  console.log("Start Block:", start.toString());
  console.log("End Block:", end.toString());
  console.log("Current Block:", currentBlock);
  console.log("Total Staked Supply:", ethers.formatEther(supply));
  
  if (currentBlock > start) {
    const elapsed = BigInt(currentBlock) - start;
    const totalRewardsNeeded = elapsed * rewardPerBlock;
    console.log("Blocks Elapsed:", elapsed.toString());
    console.log("Approx Rewards Needed:", ethers.formatEther(totalRewardsNeeded));
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
