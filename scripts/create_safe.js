const { ethers } = require("hardhat");
const Safe = require("@safe-global/protocol-kit").default;

async function main() {
  const [deployer] = await ethers.getSigners();
  console.log("Deploying Safe with account:", deployer.address);

  // Generate 2 additional owners for the 2-of-3 multisig
  const owner2 = ethers.Wallet.createRandom();
  const owner3 = ethers.Wallet.createRandom();

  console.log("Owner 1 (Deployer):", deployer.address);
  console.log("Owner 2:", owner2.address);
  console.log("Owner 3:", owner3.address);

  const safeAccountConfig = {
    owners: [
      deployer.address,
      owner2.address,
      owner3.address
    ],
    threshold: 2,
  };

  console.log("Initializing Protocol Kit with predicted Safe...");
  const protocolKit = await Safe.init({
    provider: process.env.API_URL,
    signer: process.env.PRIVATE_KEY,
    predictedSafe: {
      safeAccountConfig
    }
  });

  console.log("Creating Safe deployment transaction...");
  const deploymentTransaction = await protocolKit.createSafeDeploymentTransaction();
  
  console.log("Executing deployment transaction...");
  const txResponse = await deployer.sendTransaction({
    to: deploymentTransaction.to,
    value: deploymentTransaction.value,
    data: deploymentTransaction.data
  });

  console.log("Transaction sent! Hash:", txResponse.hash);
  await txResponse.wait();

  const safeAddress = await protocolKit.getAddress();
  console.log("Safe deployed successfully at:", safeAddress);

  // Save the details for the frontend
  const fs = require('fs');
  const path = require('path');
  const config = {
    safeAddress,
    owners: [
      { address: deployer.address, name: "Admin (You)" },
      { address: owner2.address, name: "Guardian 1", pk: owner2.privateKey },
      { address: owner3.address, name: "Guardian 2", pk: owner3.privateKey }
    ],
    threshold: 2
  };
  
  const configPath = path.join(__dirname, '../src/frontend/contracts/safe-config.json');
  fs.writeFileSync(configPath, JSON.stringify(config, null, 2));
  console.log("Safe config saved to:", configPath);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
