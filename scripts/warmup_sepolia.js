const { ethers } = require("ethers");
const fs = require("fs");
const path = require("path");

async function main() {
  const provider = new ethers.JsonRpcProvider("https://eth-sepolia.g.alchemy.com/v2/BFjTtbanxS5n2OC708mYTHPpIsk4zzot");
  const wallet = new ethers.Wallet("d56a8b6b3b47b74df2b4ae8a80faeafc4c56efd16ab106096be835ca86e30f6d", provider);
  const deployer = wallet.address;

  const getContract = (name) => {
    const address = require(`../src/frontend/contracts/${name}-address.json`).address;
    const abi = require(`../src/frontend/contracts/${name}.json`).abi;
    return new ethers.Contract(address, abi, wallet);
  };

  const router = getContract("AMMRouter");
  const sdfToken = getContract("SimpleDeFiToken");
  const fooToken = getContract("FooToken");
  const barToken = getContract("BarToken");
  const weth = getContract("WETH");

  const tokens = [
    { contract: sdfToken, amount: "1000", eth: "0.01" },
    { contract: fooToken, amount: "1000", eth: "0.01" },
    { contract: barToken, amount: "1000", eth: "0.01" }
  ];

  console.log("Starting Warmup: Adding Liquidity to Sepolia Pools...");

  for (const token of tokens) {
    const symbol = await token.contract.symbol();
    console.log(`\nProcessing ${symbol}...`);

    try {
      // Approve Router
      console.log(`Approving Router for ${symbol}...`);
      const approveTx = await token.contract.approve(router.target, ethers.parseEther("1000000"));
      await approveTx.wait();
      
      // Add Liquidity
      console.log(`Adding liquidity for ${symbol}/ETH...`);
      const deadline = Math.floor(Date.now() / 1000) + 600;
      const addLiquidityTx = await router.addLiquidityETH(
        token.contract.target,
        ethers.parseEther(token.amount),
        0, 0,
        deployer,
        deadline,
        { value: ethers.parseEther(token.eth) }
      );
      await addLiquidityTx.wait();
      console.log(`✅ ${symbol}/ETH Pool created and liquidity added!`);
    } catch (e) {
      console.error(`❌ Failed to add liquidity for ${symbol}:`, e.message);
    }
  }

  console.log("\nWarmup Complete! Swapping should now work for these tokens.");
}

main().catch(console.error);
