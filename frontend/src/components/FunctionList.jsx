import React from 'react';
import clsx from 'classnames';
import { CONTRACTS } from '../contracts';
import { useHubStore } from '../state/useHubStore';

export function FunctionList() {
  const { contract, fn, setFn } = useHubStore();
  const { abi, order } = CONTRACTS[contract];

  const functions = abi.filter((item) => item.type === 'function');
  const sorted = [...functions].sort((a, b) => {
    const ia = order.indexOf(a.name);
    const ib = order.indexOf(b.name);
    if (ia === -1 && ib === -1) return a.name.localeCompare(b.name);
    if (ia === -1) return 1;
    if (ib === -1) return -1;
    return ia - ib;
  });

  return (
    <div className="fn-list">
      {sorted.map((item) => {
        const isView = item.stateMutability === 'view' || item.stateMutability === 'pure';
        const signature = `${item.name}(${(item.inputs || []).map((i) => i.type).join(',')})`;
        return (
          <button
            key={signature}
            className={clsx('fn-item', {
              active: fn?.signature === signature,
              view: isView,
            })}
            onClick={() => setFn({ ...item, signature })}
          >
            {item.name}
            </button>
        );
      })}
    </div>
  );
}
