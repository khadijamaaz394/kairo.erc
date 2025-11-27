import React, { useMemo, useState } from 'react';
import { parseGwei } from 'viem';
import {
  useAccount,
  useReadContract,
  useWriteContract,
  useWaitForTransactionReceipt,
  useChainId,
} from 'wagmi';
import { CONTRACTS } from '../contracts';
import { useHubStore } from '../state/useHubStore';
import { ConnectWallet } from './ConnectWallet';

const parseArg = (type, value) => {
  if (value === undefined || value === null || value === '') return undefined;
  if (type.endsWith('[]')) {
    const base = type.replace('[]', '');
    return value
      .split(',')
      .map((v) => v.trim())
      .filter(Boolean)
      .map((v) => parseArg(base, v));
  }
  if (type.startsWith('uint') || type.startsWith('int')) {
    const trimmed = String(value).trim();
    if (!/^[-]?\d+$/.test(trimmed)) {
      throw new Error(`Expected integer for ${type}`);
    }
    return BigInt(trimmed);
  }
  if (type === 'bool') {
    return value === 'true' || value === '1';
  }
  return value;
};

const formatResult = (value) => {
  if (typeof value === 'bigint') return value.toString();
  if (Array.isArray(value)) return value.map((v) => formatResult(v));
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, formatResult(v)]));
  }
  return value;
};

const safeStringify = (value) =>
  JSON.stringify(formatResult(value), (key, val) => (typeof val === 'bigint' ? val.toString() : val));

export function FunctionPanel() {
  const { contract, fn, args, setArg } = useHubStore();
  const { address } = useAccount();
  const connectedChainId = useChainId();
  const { address: contractAddress, abi, chainId } = CONTRACTS[contract];
  const [txHash, setTxHash] = useState(null);
  const [localError, setLocalError] = useState(null);
  const [file, setFile] = useState(null);
  const [uploadStatus, setUploadStatus] = useState('');
  const uploadApi = import.meta.env.VITE_UPLOAD_API_URL; // optional backend endpoint

  const activeFn = fn || { name: '', stateMutability: 'view', inputs: [] };
  const hasFn = Boolean(fn);
  const isRead = activeFn.stateMutability === 'view' || activeFn.stateMutability === 'pure';
  const inputs = activeFn.inputs || [];
  const chainMismatch = connectedChainId !== undefined && connectedChainId !== chainId;
  const isAutoMint1155 =
    fn?.name === 'mintTo' &&
    fn?.inputs?.length === 3 &&
    fn.inputs[0]?.type === 'address' &&
    fn.inputs[1]?.type === 'string' &&
    fn.inputs[2]?.type === 'uint256';
  const isAutoMint721 =
    contract === 'erc721' &&
    fn?.name === 'mintTo' &&
    fn?.inputs?.length === 2 &&
    fn.inputs[0]?.type === 'address' &&
    fn.inputs[1]?.type === 'string';

  const rawArgs = useMemo(() => inputs.map((input) => args[input.name]), [inputs, args]);

  const handleFileSelect = (e) => {
    const f = e.target.files?.[0];
    if (f) {
      setFile(f);
      setUploadStatus(`Selected ${f.name} (${Math.round(f.size / 1024)} KB)`);
    }
  };

  const pinFileToIPFS = async (selectedFile) => {
    const data = new FormData();
    data.append('file', selectedFile);
    const res = await fetch(`${uploadApi}/upload-file`, {
      method: 'POST',
      body: data,
    });
    if (!res.ok) throw new Error(`Upload API failed: ${await res.text()}`);
    const json = await res.json();
    return json.uri || json.IpfsHash || json.ipfsUri;
  };

  const pinJSONToIPFS = async (json) => {
    const res = await fetch(`${uploadApi}/upload-metadata`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(json),
    });
    if (!res.ok) throw new Error(`Upload API failed: ${await res.text()}`);
    const data = await res.json();
    return data.uri || data.IpfsHash || data.ipfsUri;
  };

  const {
    data: readResult,
    isFetching: reading,
    error: readError,
    refetch,
  } = useReadContract({
    abi,
    address: hasFn ? contractAddress : undefined,
    functionName: activeFn.name,
    args: rawArgs,
    chainId,
    query: { enabled: false },
  });

  const {
    writeContractAsync,
    isPending: writing,
    error: writeError,
  } = useWriteContract();

  const {
    data: receipt,
    isLoading: waiting,
  } = useWaitForTransactionReceipt({
    hash: txHash,
    query: { enabled: Boolean(txHash) },
  });

  const onSubmit = async (event) => {
    event.preventDefault();
    setLocalError(null);
    if (!hasFn) return;
    const missing = inputs.some((input) => {
      const val = args[input.name];
      return val === undefined || val === '';
    });
    if (missing) {
      setLocalError('Please fill all parameters.');
      return;
    }
    let parsedArgs;
    try {
      parsedArgs = inputs.map((input) => parseArg(input.type, args[input.name]));
    } catch (err) {
      setLocalError(err.message);
      return;
    }

    if (isRead) {
      await refetch({ throwOnError: false, queryKey: ['read', activeFn.name, parsedArgs] });
      return;
    }
    const hash = await writeContractAsync({
      abi,
      address: contractAddress,
      functionName: activeFn.name,
      args: parsedArgs,
      chainId,
      // Set a sane gas limit to avoid provider caps (e.g., 0x1000000 on some RPCs).
      gas: 800000n,
      maxFeePerGas: parseGwei('30'),
      maxPriorityFeePerGas: parseGwei('2'),
    });
    setTxHash(hash);
  };

  const onMintWithUpload = async (event) => {
    event.preventDefault();
    setLocalError(null);
    if (chainMismatch) {
      setLocalError('Switch network to match the contract.');
      return;
    }
    if (!uploadApi) {
      setLocalError('Set VITE_UPLOAD_API_URL to a backend that handles uploads.');
      return;
    }
    if (!file) {
      setLocalError('Select a media file first.');
      return;
    }
    const to = args[inputs[0]?.name] || address;
    const amountRaw = args[inputs[2]?.name];
    if (!to) {
      setLocalError('Enter a recipient address.');
      return;
    }
    if (!amountRaw) {
      setLocalError('Enter an amount.');
      return;
    }
    let amount;
    try {
      amount = parseArg('uint256', amountRaw);
    } catch (err) {
      setLocalError(err.message);
      return;
    }

    try {
      setUploadStatus('Uploading media to IPFS...');
      const imageUri = await pinFileToIPFS(file);
      setUploadStatus('Uploading metadata to IPFS...');
      const metadata = {
        name: args.name || file.name,
        description: args.description || '',
        image: imageUri,
      };
      const metadataUri = await pinJSONToIPFS(metadata);
      setUploadStatus(`Metadata pinned: ${metadataUri}`);

      const hash = await writeContractAsync({
        abi,
        address: contractAddress,
        functionName: activeFn.name,
        args: [to, metadataUri, amount],
        chainId,
        gas: 800000n,
        maxFeePerGas: parseGwei('30'),
        maxPriorityFeePerGas: parseGwei('2'),
      });
      setTxHash(hash);
      setUploadStatus('Transaction sent');
    } catch (err) {
      setLocalError(err.message);
      setUploadStatus('');
    }
  };

  const status = (() => {
    if (reading) return 'Reading…';
    if (writing) return 'Confirm in wallet…';
    if (waiting) return 'Waiting for confirmation…';
    return isRead ? 'Execute' : 'Send';
  })();

  if (!hasFn) {
    return (
      <div className="fn-panel empty">
        <div className="fn-empty">Pick a function on the left to get started.</div>
        <ConnectWallet />
      </div>
    );
  }

  return (
    <form className="fn-panel" onSubmit={onSubmit}>
      <div className="fn-header">
        <div>
          <div className="fn-title">{activeFn.name}</div>
          <div className="fn-subtitle">{activeFn.stateMutability}</div>
        </div>
        <ConnectWallet />
      </div>

      {chainMismatch && (
        <div className="fn-error">
          Wrong network. Switch MetaMask to chainId {chainId} then retry.
        </div>
      )}

      {(isAutoMint1155 || isAutoMint721) ? (
        <>
          <div className="fn-inputs">
            <label className="fn-field">
              <span className="fn-label">to (address)</span>
              <input
                value={args[inputs[0].name] ?? address ?? ''}
                onChange={(e) => setArg(inputs[0].name, e.target.value)}
                placeholder="0x recipient"
              />
            </label>
            <label className="fn-field">
              <span className="fn-label">name</span>
              <input
                value={args.name ?? ''}
                onChange={(e) => setArg('name', e.target.value)}
                placeholder="NFT name"
              />
            </label>
            <label className="fn-field">
              <span className="fn-label">description</span>
              <input
                value={args.description ?? ''}
                onChange={(e) => setArg('description', e.target.value)}
                placeholder="Description"
              />
            </label>
            {isAutoMint1155 && (
              <label className="fn-field">
                <span className="fn-label">amount</span>
                <input
                  value={args[inputs[2].name] ?? ''}
                  onChange={(e) => setArg(inputs[2].name, e.target.value)}
                  placeholder="e.g. 1"
                />
              </label>
            )}
            <label className="fn-field">
              <span className="fn-label">media file</span>
              <input type="file" accept="image/*,video/*,audio/*" onChange={handleFileSelect} />
              {uploadStatus && <div className="fn-result muted">{uploadStatus}</div>}
            </label>
          </div>
          <button
            className="fn-cta"
            type="button"
            disabled={writing || waiting || chainMismatch}
            title={chainMismatch ? 'Switch network' : ''}
            onClick={onMintWithUpload}
          >
            {writing ? 'Confirm in wallet…' : waiting ? 'Waiting…' : 'Upload & Mint'}
          </button>
        </>
      ) : (
        <>
          <div className="fn-inputs">
            {inputs.map((input) => (
              <label key={input.name} className="fn-field">
                <span className="fn-label">
                  {input.name} <span className="fn-type">({input.type})</span>
                </span>
                <input
                  value={args[input.name] ?? ''}
                  onChange={(e) => setArg(input.name, e.target.value)}
                  placeholder={input.type}
                />
              </label>
            ))}
            {inputs.length === 0 && <div className="fn-empty muted">No params required.</div>}
          </div>

          <button
            className="fn-cta"
            type="submit"
            disabled={reading || writing || waiting || chainMismatch}
            title={chainMismatch ? 'Switch network' : ''}
          >
            {status}
          </button>
        </>
      )}

      <div className="fn-output-card">
        <div className="fn-output-title">{isRead ? 'Result' : 'Transaction'}</div>
        {isRead ? (
          <>
            {readError && <div className="fn-error">{readError.message}</div>}
            {localError && <div className="fn-error">{localError}</div>}
            {reading && <div className="fn-result muted">Reading…</div>}
            {readResult !== undefined && !readError && (
              <div className="fn-result">{safeStringify(readResult)}</div>
            )}
            {!reading && readResult === undefined && !readError && (
              <div className="fn-result muted">Run to view result.</div>
            )}
          </>
        ) : (
          <>
            {writeError && <div className="fn-error">{writeError.message}</div>}
            {localError && <div className="fn-error">{localError}</div>}
            {writing && <div className="fn-result muted">Confirm in wallet…</div>}
            {txHash && <div className="fn-hash">Tx: {txHash}</div>}
            {waiting && <div className="fn-result muted">Waiting for confirmation…</div>}
            {receipt && (
              <div className="fn-receipt">
                Confirmed in block {receipt?.blockNumber?.toString?.() || ''}{' '}
                {receipt?.status === 'success' || receipt?.status === 1 ? '✅' : ''}
              </div>
            )}
          </>
        )}
      </div>
    </form>
  );
}
