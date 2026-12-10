// Browser wallets found through EIP-6963. With several extensions installed
// (Zerion, MetaMask, Rabby...) they all fight over window.ethereum, so we ask
// each one to announce itself and connect to the one the user picks.

export type InjectedWallet = {
  rdns: string;
  name: string;
  icon: string;
  provider: unknown;
};

type AnnounceEvent = Event & {
  detail?: { info?: { rdns?: string; name?: string; icon?: string }; provider?: unknown };
};

const STORAGE_KEY = 'refi.injectedWallet';
const EMPTY: InjectedWallet[] = [];

const wallets = new Map<string, InjectedWallet>();
const listeners = new Set<() => void>();
let snapshot: InjectedWallet[] = EMPTY;
let started = false;

function start() {
  if (started || typeof window === 'undefined') return;
  started = true;
  window.addEventListener('eip6963:announceProvider', (event: AnnounceEvent) => {
    const info = event.detail?.info;
    const provider = event.detail?.provider;
    if (!info?.rdns || !provider) return;
    wallets.set(info.rdns, {
      rdns: info.rdns,
      name: info.name || info.rdns,
      icon: info.icon || '',
      provider,
    });
    snapshot = Array.from(wallets.values());
    listeners.forEach((listener) => listener());
  });
  window.dispatchEvent(new Event('eip6963:requestProvider'));
}

export function subscribeInjectedWallets(listener: () => void) {
  start();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getInjectedWallets() {
  return snapshot;
}

export function getServerInjectedWallets() {
  return EMPTY;
}

export function selectInjectedWallet(rdns: string | null) {
  try {
    if (rdns) window.localStorage.setItem(STORAGE_KEY, rdns);
    else window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Storage can be blocked. The choice then lasts for this page only.
  }
  selected = rdns;
}

let selected: string | null | undefined;

function selectedRdns() {
  if (selected !== undefined) return selected;
  try {
    selected = window.localStorage.getItem(STORAGE_KEY);
  } catch {
    selected = null;
  }
  return selected;
}

// Provider the injected connector talks to: the wallet the user picked, or
// window.ethereum when the wallet does not announce itself (in-app browsers).
export function getInjectedProvider() {
  if (typeof window === 'undefined') return undefined;
  start();
  const rdns = selectedRdns();
  const picked = rdns ? wallets.get(rdns) : undefined;
  if (picked) return picked.provider;
  const ethereum = (window as { ethereum?: { providers?: unknown[] } }).ethereum;
  if (ethereum?.providers && ethereum.providers.length > 0) return ethereum.providers[0];
  return ethereum;
}

export function hasInjectedProvider() {
  return !!getInjectedProvider();
}
