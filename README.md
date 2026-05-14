# DeFiApps: Advanced Multi-Module DeFi Ecosystem

A high-fidelity Decentralized Finance (DeFi) infrastructure featuring a suite of professional-grade modules including an Automated Market Maker (AMM), Yield Farming, Staking Protocol, Over-collateralized Lending, and a Multisig Treasury Governance system.

---

##  Key Modules

### 1.  Multisig Treasury (Gnosis Safe)
*   **Safe Address**: `0xbe66148c0323bB1CaD50998B40029a0FaE347F4f`
*   **Governance**: 2-of-3 multisig configuration for high-security fund management.
*   **Flow**: Create, sign (approve), and execute governance proposals directly from the dashboard.
*   **Integration**: Powered by `@safe-global/protocol-kit` and custom Transaction Service integration.

### 2.  AMM & Liquidity (Swap)
*   **Architecture**: Uniswap V2-style Factory/Router system.
*   **Features**: Token exchange with price impact estimation and liquidity pool management.
*   **Token**: Native **SDFT** (Sepolia DeFi Token).

### 3.  Farming & Staking
*   **Staking**: Earn rewards by locking assets in high-yield reward pools.
*   **Farming**: Advanced yield farming with dynamic pool creation and LP token incentives.

### 4.  Lending & Borrowing
*   **Collateralized Loans**: Deposit assets to borrow against them with real-time health factor monitoring.
*   **Oracle Integration**: Price feeds powered by a custom `PriceOracle` with automated updates.

---

##  A to Z Feature Index

*   **A** - **AMM (Automated Market Maker)**: Seamless token swaps with low slippage.
*   **B** - **Borrowing**: Over-collateralized loans with dynamic health factors.
*   **C** - **Caching**: Redis-powered API layer for lightning-fast data retrieval.
*   **D** - **Dashboard**: Unified views for treasury assets and user positions.
*   **E** - **Event Monitoring**: Real-time on-chain event tracking via backend listeners.
*   **F** - **Farming**: Dynamic yield farming with incentive-based rewards.
*   **G** - **Governance**: 2-of-3 multisig vault for decentralized decision making.
*   **H** - **Health Factor**: Real-time risk monitoring for lending positions.
*   **I** - **Internal API**: High-performance Fastify server with JSON-RPC optimization.
*   **L** - **Liquidity Provision**: Add/remove liquidity to earn swap fees.
*   **M** - **Multisig Control**: Gnosis Safe integration for treasury security.
*   **O** - **Oracles**: Accurate price feeds for cross-asset lending and swaps.
*   **P** - **Proposals**: On-chain governance actions with signature collection.
*   **R** - **Rewards**: LP token staking and reward harvesting logic.
*   **S** - **Staking**: Secure asset locking for yield generation.
*   **T** - **Treasury**: Secure vault for protocol-owned assets.
*   **U** - **UI/UX**: Premium Glassmorphism design system for a superior experience.
*   **Y** - **Yield Optimization**: Strategic reward distribution across pools.

---

##  Detailed Tech Stack (A to Z)

| Category | Technology / Library |
| :--- | :--- |
| **Blockchain** | Solidity (0.8.24), Hardhat, OpenZeppelin, Ethers.js v6 |
| **Governance** | Safe Protocol Kit, Safe API Kit, Gnosis Safe Smart Accounts |
| **Frontend** | React 18, Material UI (MUI), Emotion, React Router v6 |
| **Backend** | Fastify (Node.js), Fastify CORS, Fastify Redis |
| **Data Layer** | Redis (IORedis), In-memory Fallback System |
| **Design** | Glassmorphism Principles, Custom HSL Tokens, Lucide Icons |
| **Tooling** | Nodemon, Concurrently, Dotenv, TypeScript |
| **UX** | React Toastify, MUI Transitions, Framer Motion (Subtle Micro-interactions) |

---

##  Getting Started

### 1. Prerequisites
- **Node.js**: v18+
- **Wallet**: MetaMask configured for **Ethereum Sepolia Testnet**.

### 2. Installation
```bash
git clone <repo-url>
cd defi-apps
npm install --legacy-peer-deps
```

### 3. Running the App
The project uses `concurrently` to start both the frontend and backend with a single command:
```bash
npm run dev
```
*   **Frontend**: [http://localhost:3000](http://localhost:3000)
*   **Backend**: [http://localhost:3001](http://localhost:3001) (with `nodemon` auto-restart)

---

## API Endpoints

### Treasury & Governance
- `GET /api/treasury/info`: Fetch multisig status, owners, and balance.
- `GET /api/treasury/proposals`: Retrieve current and past governance proposals (cached).

### Core DeFi
- `GET /api/tokens/:address`: ERC20 metadata and balances.
- `GET /api/pools/amm`: AMM liquidity pool reserve tracking.
- `GET /api/staking/pools`: Active reward pools status.
- `GET /api/lending/health/:user`: Health factor calculation for active loans.

---

## Contract Addresses (Sepolia)

| Contract | Address |
| :--- | :--- |
| **SDFT Token** | `0xe97466c75593f4f9ba53F077842dd725120344e4` |
| **Multisig Safe** | `0xbe66148c0323bB1CaD50998B40029a0FaE347F4f` |
| **Staking Pool** | `0x5f2d8bd8bA6a7977485905EB1A50EEc4d2aEfFD7` |
| **Asset Pool** | `0xb18b90689DbA26D43FA98813a4b9B87C85fbD019` |

---

**Developed for the frontier of decentralized finance.** 
