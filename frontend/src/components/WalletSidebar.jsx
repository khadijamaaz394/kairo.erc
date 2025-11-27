import React, { useEffect, useMemo, useState } from 'react';
import { useAccount, useBalance, useReadContract } from 'wagmi';
import { CONTRACTS } from '../contracts';

export function WalletSidebar() {
  const { address } = useAccount();
  const ethBalance = useBalance({ address });
  const [nfts, setNfts] = useState([]);

  const erc20 = CONTRACTS.erc20;
  const alchemyKey = import.meta.env.VITE_ALCHEMY_API_KEY;
  const uploadApiBase = import.meta.env.VITE_UPLOAD_API_URL;

  const erc20Bal = useReadContract({
    abi: erc20.abi,
    address: erc20.address,
    functionName: 'balanceOf',
    args: address ? [address] : undefined,
    query: { enabled: Boolean(address) },
  });

  const display = (res) => {
    if (res?.error) return '—';
    if (res?.isFetching) return '...';
    const val = res?.data;
    if (typeof val === 'bigint') return val.toString();
    return val ?? '—';
  };

  const eth = ethBalance.data?.formatted
    ? `${parseFloat(ethBalance.data.formatted).toFixed(5)} ${ethBalance.data.symbol}`
    : display(ethBalance);

  const formatKoin = (res) => {
    const raw = res?.data;
    if (typeof raw !== 'bigint') return display(res);
    // assume 18 decimals
    const tokens = Number(raw) / 1e18;
    if (!isFinite(tokens)) return display(res);
    if (tokens >= 1e9) return `${(tokens / 1e9).toFixed(2)} B`;
    if (tokens >= 1e6) return `${(tokens / 1e6).toFixed(2)} M`;
    if (tokens >= 1e3) return `${(tokens / 1e3).toFixed(2)} K`;
    return tokens.toFixed(2);
  };

  const shortAddress = useMemo(() => {
    if (!address) return 'Not connected';
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  }, [address]);

  useEffect(() => {
    const fetchAlchemy = async () => {
      if (!address) return;
      const useProxy = Boolean(uploadApiBase);
      const base = uploadApiBase || `https://eth-sepolia.g.alchemy.com/v2/${alchemyKey}`;
      if (!uploadApiBase && !alchemyKey) return;
      try {
        const nftUrl = useProxy
          ? `${base}/alchemy/nfts?owner=${address}`
          : `${base}/getNFTs/?owner=${address}`;
        const nftRes = await fetch(nftUrl);
        const nftJson = await nftRes.json();
        setNfts(nftJson?.ownedNfts || []);
      } catch (err) {
        console.warn('Alchemy fetch failed', err);
      }
    };
    fetchAlchemy();
  }, [address, alchemyKey, uploadApiBase]);

  return (
    <div className="sidebar">
      <div className="wallet-card">
        <div className="wallet-row">
          <div className="wallet-avatar">{shortAddress.slice(0, 1)}</div>
          <div className="wallet-meta">
            <div className="wallet-address">{shortAddress}</div>
            <div className="wallet-sub">Connected</div>
          </div>
        </div>
        <div className="wallet-balance">{eth}</div>
      </div>

      <div className="sidebar-item">
        <div className="label">KOIN (ERC20)</div>
        <div className="value">{formatKoin(erc20Bal)}</div>
      </div>

      <div className="sidebar-item">
        <div className="label">NFTs</div>
        <div className="value">{nfts.length === 0 ? '—' : `${nfts.length} NFTs`}</div>
      </div>
    </div>
  );
}
