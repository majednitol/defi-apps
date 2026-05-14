const { ethers } = require("hardhat");
require('dotenv').config();

async function main() {
    const [deployer] = await ethers.getSigners();
    const safeAddress = process.env.SAFE_ADDRESS;
    
    console.log("Funding Safe:", safeAddress);
    console.log("From Account:", deployer.address);
    
    const amount = ethers.parseEther("0.05");
    const tx = await deployer.sendTransaction({
        to: safeAddress,
        value: amount
    });
    
    console.log("Transaction Hash:", tx.hash);
    await tx.wait();
    console.log("Safe funded successfully!");
}

main().catch(console.error);
