import { BrowserProvider, JsonRpcProvider } from 'ethers';
import { InjectedConnector } from "@web3-react/injected-connector";
import { WalletConnectConnector } from "@web3-react/walletconnect-connector";
import { Buffer } from "buffer";
import { ethers } from 'ethers';

if (!window.Buffer) {
  window.Buffer = Buffer;
}

export const getLibrary = provider => {
  return new BrowserProvider(provider);
}

export const ETHEREUM_NETWORK_ID = 1;
export const SEPOLIA_NETWORK_ID = 11155111;
export const LOCAL_NETWORK_ID = 31337

// ONLY support Sepolia and Local for this project
export const injectedConnector = new InjectedConnector({ supportedChainIds: [SEPOLIA_NETWORK_ID, LOCAL_NETWORK_ID] });

export const switchNetwork = async () => {
  if (window.ethereum) {
    try {
      await window.ethereum.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: `0x${SEPOLIA_NETWORK_ID.toString(16)}` }],
      });
    } catch (error) {
      if (error.code === 4902) {
        // Add Sepolia network if it doesn't exist
        await window.ethereum.request({
          method: 'wallet_addEthereumChain',
          params: [{
            chainId: `0x${SEPOLIA_NETWORK_ID.toString(16)}`,
            chainName: 'Sepolia Test Network',
            nativeCurrency: { name: 'Sepolia ETH', symbol: 'ETH', decimals: 18 },
            rpcUrls: ['https://sepolia.infura.io/v3/'],
            blockExplorerUrls: ['https://sepolia.etherscan.io/']
          }]
        });
      }
    }
  }
}

export const walletConnectConnector = new WalletConnectConnector({
  rpc: { [SEPOLIA_NETWORK_ID]: "https://eth-sepolia.g.alchemy.com/v2/BFjTtbanxS5n2OC708mYTHPpIsk4zzot" },
  qrcode: true,
});

export const localProvider = new JsonRpcProvider(process.env.REACT_APP_LOCAL_RPC_URL || "http://127.0.0.1:8545");