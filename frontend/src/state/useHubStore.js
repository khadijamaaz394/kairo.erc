import { create } from 'zustand';

const emptyFn = { name: '', signature: '', stateMutability: 'view', inputs: [] };

export const useHubStore = create((set) => ({
  contract: 'erc20',
  fn: null,
  args: {},
  setContract: (contract) => set({ contract, fn: null, args: {} }),
  setFn: (fn) => set({ fn: fn || emptyFn, args: {} }),
  setArg: (name, value) =>
    set((state) => ({
      args: { ...state.args, [name]: value },
    })),
  resetArgs: () => set({ args: {} }),
}));
