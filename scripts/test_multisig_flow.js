const Safe = require('@safe-global/protocol-kit').default;
const { ethers } = require('ethers');
require('dotenv').config();

async function main() {
    const provider = new ethers.JsonRpcProvider(process.env.API_URL);
    const safeAddress = process.env.SAFE_ADDRESS;
    const adminKey = process.env.PRIVATE_KEY;
    
    const safeConfig = require('../src/frontend/contracts/safe-config.json');
    const guardian1Key = safeConfig.owners[1].pk;

    console.log('1. Initializing Protocol Kits...');
    const protocolKitOwner1 = await Safe.init({
        provider: process.env.API_URL,
        signer: adminKey,
        safeAddress
    });

    const protocolKitOwner2 = await Safe.init({
        provider: process.env.API_URL,
        signer: guardian1Key,
        safeAddress
    });

    console.log('2. Creating Transaction (Transfer 0.01 ETH to Admin)...');
    const safeTransactionData = {
        to: '0xe1f1a5093254b350C55514f8b9DBb40b996170C0',
        value: ethers.parseEther('0.01').toString(),
        data: '0x'
    };

    const safeTransaction = await protocolKitOwner1.createTransaction({ transactions: [safeTransactionData] });
    
    console.log('3. Signing with Admin...');
    const signedSafeTransaction1 = await protocolKitOwner1.signTransaction(safeTransaction);

    console.log('4. Signing with Guardian 1...');
    // We need to sign the ALREADY signed transaction or pass the signatures
    const signedSafeTransaction2 = await protocolKitOwner2.signTransaction(signedSafeTransaction1);

    console.log('5. Executing Transaction...');
    // The threshold is 2, so signedSafeTransaction2 should have both signatures
    const safeResponse = await protocolKitOwner1.executeTransaction(signedSafeTransaction2);
    
    console.log('Transaction sent! Hash:', safeResponse.hash);
    
    await safeResponse.transactionResponse.wait();
    console.log('✅ Multisig flow complete! 0.01 ETH transferred from Safe to Admin.');
}

main().catch(console.error);
