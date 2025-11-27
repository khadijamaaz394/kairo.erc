import erc20Abi from './abi/erc20.json';
import erc721Abi from './abi/erc721.json';
import erc1155Abi from './abi/erc1155.json';

// metaaadataaa
export const CONTRACTS = {
  erc20: {
    key: 'erc20',
    label: 'IRC 20',
    address: import.meta.env.VITE_ERC20_ADDRESS || '0xYourErc20AddressHere',
    chainId: Number(import.meta.env.VITE_CHAIN_ID || 31337),
    abi: erc20Abi,
    order: [
      'transfer',
      'transferFrom',
      'approve',
      'allowance',
      'balanceOf',
      'totalSupply',
      'name',
      'symbol',
      'decimals',
    ],
  },
  erc721: {
    key: 'erc721',
    label: 'IRC 721',
    address: import.meta.env.VITE_ERC721_ADDRESS || '0xYourErc721AddressHere',
    chainId: Number(import.meta.env.VITE_CHAIN_ID || 31337),
    abi: erc721Abi,
    order: [
      'mintTo',
      'safeTransferFrom',
      'transferFrom',
      'setApprovalForAll',
      'approve',
      'balanceOf',
      'ownerOf',
      'isApprovedForAll',
      'name',
      'symbol',
      'tokenURI',
      'totalSupply',
    ],
  },
  erc1155: {
    key: 'erc1155',
    label: 'IRC 1155',
    address: import.meta.env.VITE_ERC1155_ADDRESS || '0xYourErc1155AddressHere',
    chainId: Number(import.meta.env.VITE_CHAIN_ID || 31337),
    abi: erc1155Abi,
    order: [
      'mintTo',
      'safeTransferFrom',
      'safeBatchTransferFrom',
      'setApprovalForAll',
      'balanceOf',
      'balanceOfBatch',
      'isApprovedForAll',
      'uri',
      'name',
      'symbol',
      'totalSupply',
    ],
  },
};

export const CONTRACT_KEYS = Object.keys(CONTRACTS);
