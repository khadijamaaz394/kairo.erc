import React, { useState } from 'react';
import { ContractTabs } from './ContractTabs';
import { FunctionList } from './FunctionList';
import { FunctionPanel } from './FunctionPanel';
import { WalletSidebar } from './WalletSidebar';

export function ContractUI() {
  const [showWallet, setShowWallet] = useState(false);

  return (
    <div className="page">
      <ContractTabs />
      <div className="wallet-button-wrap">
        <button className="wallet-toggle" onClick={() => setShowWallet((v) => !v)}>
          {showWallet ? '🗙' : 'Wallet'}
        </button>
      </div>
      <div className={`layout ${showWallet ? 'show-sidebar' : 'hide-sidebar'}`}>
        <div className="panel">
          <FunctionList />
          <FunctionPanel />
        </div>
        {showWallet && (
          <div className="wallet-column">
            <WalletSidebar />
          </div>
        )}
      </div>
    </div>
  );
}
