import { createConfig, http } from 'wagmi';
import { mainnet, sepolia, localhost } from 'wagmi/chains';
import { injected } from 'wagmi/connectors';

const sepoliaRpc = import.meta.env.VITE_SEPOLIA_RPC_URL;

// Wagmi client with MetaMask w/ public or custom RPC URLs
export const config = createConfig({
  chains: [localhost, sepolia, mainnet],
  transports: {
    [localhost.id]: http('http://127.0.0.1:8545'),
    [sepolia.id]: http(sepoliaRpc || undefined),
    [mainnet.id]: http(),
  },
  connectors: [injected()],
  ssr: false,
});

export const SUPPORTED_CHAIN_IDS = [localhost.id, sepolia.id, mainnet.id];
