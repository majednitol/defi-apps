# DeFi Platform Project Map

## Overview
A comprehensive DeFi ecosystem featuring Swap, Staking, Farming, Lending, and a Multisig Treasury.

##  Core Infrastructure
- **Network**: Ethereum Sepolia Testnet (Chain ID: 11155111)
- **Frontend**: React (MUI + Glassmorphism Design System)
- **Backend**: Fastify (Node.js) + Redis
- **Smart Contracts**: Solidity (Hardhat)

##  Multisig Treasury (Gnosis Safe)
- **Safe Address**: `0xbe66148c0323bB1CaD50998B40029a0FaE347F4f`
- **Configuration**: 2-of-3 Governance
- **Owners**:
  - Admin (Deployer): `0xe1f1a5093254b350C55514f8b9DBb40b996170C0`
  - Guardian 1: Generated on deployment
  - Guardian 2: Generated on deployment
- **Frontend**: `/treasury` - Dashboard and Proposal creation
- **Backend**: `/api/treasury` - Safe info and proposal tracking (via Safe API Kit)

##  Backend API (`src/backend/api`)
- `server.js`: Main entry point, plugin registration, and global providers.
- `routes/`:
  - `tokens.js`: ERC20 metadata and balances.
  - `pools.js`: Liquidity pool management.
  - `staking.js`: Rewards and staking logic.
  - `lending.js`: Asset pools and loan operations.
  - `treasury.js`: **[NEW]** Multisig governance and treasury assets.
- `services/`:
  - `contractListener.js`: Real-time on-chain event monitoring.

##  Frontend Features (`src/frontend/features`)
- `Swap/`: Token exchange with price impact estimation.
- `Liquidity/`: Add/Remove liquidity and pool tracking.
- `Stake/`: LP token staking for SDFT rewards.
- `Farm/`: Yield farming with dynamic pool creation.
- `Loan/`: Over-collateralized lending and borrowing.
- `Treasury/`: **[NEW]** Multisig dashboard and proposal submission.

##  Contract Addresses (Sepolia)
- **SDFT (Token)**: `0xe97466c75593f4f9ba53F077842dd725120344e4`
- **StakingPool**: `0x5f2d8bd8bA6a7977485905EB1A50EEc4d2aEfFD7`
- **AssetPool**: `0xb18b90689DbA26D43FA98813a4b9B87C85fbD019`
- **Treasury (Safe)**: `0xbe66148c0323bB1CaD50998B40029a0FaE347F4f`
