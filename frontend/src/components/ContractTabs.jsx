import React from 'react';
import clsx from 'classnames';
import { CONTRACTS, CONTRACT_KEYS } from '../contracts';
import { useHubStore } from '../state/useHubStore';

export function ContractTabs() {
  const { contract, setContract } = useHubStore();

  return (
    <div className="tabs">
      {CONTRACT_KEYS.map((key) => (
        <button
          key={key}
          className={clsx('tab', { active: contract === key })}
          onClick={() => setContract(key)}
        >
          {CONTRACTS[key].label}
        </button>
      ))}
    </div>
  );
}
