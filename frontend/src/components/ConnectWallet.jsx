import React from 'react';
import { useAccount, useConnect, useDisconnect } from 'wagmi';

export function ConnectWallet() {
  const { address, isConnected } = useAccount();
  const { connect, connectors, isPending, error } = useConnect();
  const { disconnect } = useDisconnect();

  const connector = connectors[0];

  return (
    <div className="connect">
      {isConnected ? (
        <>
          <div className="connect-pill">{address?.slice(0, 6)}…{address?.slice(-4)}</div>
          <button className="fn-cta ghost" type="button" onClick={() => disconnect()}>
            Disconnect
          </button>
        </>
      ) : (
        <button
          className="fn-cta"
          type="button"
          onClick={() => connect({ connector })}
          disabled={!connector || isPending}
        >
          {isPending ? 'Connecting…' : 'Connect Wallet'}
        </button>
      )}
      {error && <div className="fn-error">{error.message}</div>}
    </div>
  );
}
