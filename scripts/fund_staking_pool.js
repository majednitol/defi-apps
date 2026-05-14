const { ethers } = require("hardhat");

async function main() {
  const account = "0xe1f1a5093254b350C55514f8b9DBb40b996170C0";
  const sdftAddress = "0xe97466c75593f4f9ba53F077842dd725120344e4";
  const poolAddress = "0x5f2d8bd8bA6a7977485905EB1A50EEc4d2aEfFD7";
  
  const sdft = await ethers.getContractAt("SimpleDeFiToken", sdftAddress);
  const balance = await sdft.balanceOf(account);
  
  console.log("Wallet SDFT Balance:", ethers.formatEther(balance));
  
  console.log("Transferring 500,000 SDFT to pool...");
  const tx = await sdft.transfer(poolAddress, ethers.parseEther("500000"));
  await tx.wait();
  console.log("Transferred successfully!");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
