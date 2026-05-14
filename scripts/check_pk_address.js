const { ethers } = require("ethers");

const pk = "d56a8b6b3b47b74df2b4ae8a80faeafc4c56efd16ab106096be835ca86e30f6d";
const wallet = new ethers.Wallet(pk);
console.log(wallet.address);
