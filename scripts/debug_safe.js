const { ethers } = require('ethers');
require('dotenv').config();

async function main() {
    const provider = new ethers.JsonRpcProvider(process.env.API_URL);
    const safeAddress = process.env.SAFE_ADDRESS;
    
    console.log('Checking Safe Address:', safeAddress);
    
    const code = await provider.getCode(safeAddress);
    if (code === '0x') {
        console.log('❌ Error: No code found at address. It is not a contract!');
    } else {
        console.log('✅ Success: Contract found at address.');
    }
    
    const balance = await provider.getBalance(safeAddress);
    console.log('Balance:', ethers.formatEther(balance), 'ETH');
}

main().catch(console.error);
