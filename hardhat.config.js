require("@nomicfoundation/hardhat-toolbox");
require('dotenv').config();
require('./scripts/mine');

const SEPOLIA_API_URL = process.env.API_URL || "";
const SEPOLIA_PRIVATE_KEY = process.env.PRIVATE_KEY || "0x0000000000000000000000000000000000000000000000000000000000000001";

module.exports = {
  solidity: {
    version: "0.8.24",
    settings: {
      optimizer: {
        enabled: true,
        runs: 1000,
      },
    },
  },
  paths: {
    sources: "./src/backend/contracts",
    artifacts: "./src/backend/artifacts",
    cache: "./src/backend/cache",
    tests: "./src/backend/test"
  },
  networks: {
    ...(SEPOLIA_API_URL ? {
      sepolia: {
        url: SEPOLIA_API_URL,
        accounts: [SEPOLIA_PRIVATE_KEY]
      }
    } : {})
  }
};
