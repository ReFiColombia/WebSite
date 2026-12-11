// Lending data for the tables, built in the browser from the contract's own
// events. The Graph Studio stopped serving queries for unpublished subgraphs,
// so the site reads the event log from the chain explorer and replays it the
// same way the subgraph mapping did.
import { decodeEventLog, parseAbi } from 'viem';

const EVENTS = parseAbi([
  'event Lending(address indexed lender, uint256 amount, address indexed token, uint8 decimals, uint256 paymentDue, uint256 nonce)',
  'event Debt(address indexed debtor, uint256 amount, uint256 interests, address indexed token, uint8 decimals, uint256 nonce)',
  'event LendRepaid(address indexed lender, uint256 amount, address indexed token, uint8 decimals, uint256 nonce)',
  'event TokenAdded(address indexed tokenAddress, string symbol, string name)',
  'event UserQuotaIncreaseRequest(address indexed caller, uint16 indexed index, address indexed recipent, uint256 amount, address[] signers)',
  'event UserQuotaIncreaseRequest(address indexed caller, uint16 indexed index, address indexed recipent, address token, uint256 amount, address[] signers)',
  'event UserQuotaSigned(address indexed signer, uint16 indexed index, address indexed recipent, uint256 amount)',
]);

// Explorer APIs that return every log of a contract without a key. Networks
// that are not listed keep their tables empty.
const EXPLORER_APIS: Record<number, string> = {
  42220: 'https://celo.blockscout.com/api',
};

const PAGE_SIZE = 1000;

// Mento renamed its stablecoins. The contract logged the old symbols.
const SYMBOL_NOW: Record<string, string> = { cUSD: 'USDm', cCOP: 'COPm', cEUR: 'EURm', cREAL: 'BRLm' };

export type Lending = {
  id: string;
  lender: string;
  amount: string;
  token: string;
  currentAmount: string;
  interests: string;
  paymentDue: string;
  transactionHash: string;
  repaid: boolean;
  blockNumber: number;
};

export type LendingToken = { tokenAddress: string; symbol: string; name: string };

export type QuotaRequest = {
  id: string;
  amount: string;
  successfulSigns: number;
  signers: string[];
  signedBy: string[];
  complete: boolean;
  user: { id: string };
};

export type LendingIndex = {
  lendings: Lending[];
  tokens: LendingToken[];
  userQuotaRequests: QuotaRequest[];
};

type RawLog = {
  topics: (string | null)[];
  data: string;
  blockNumber: string;
  logIndex: string;
  transactionHash: string;
};

const EMPTY: LendingIndex = { lendings: [], tokens: [], userQuotaRequests: [] };

async function fetchLogs(api: string, address: string): Promise<RawLog[]> {
  const seen = new Set<string>();
  const logs: RawLog[] = [];
  let fromBlock = 0;
  for (;;) {
    const url = `${api}?module=logs&action=getLogs&address=${address}&fromBlock=${fromBlock}&toBlock=latest`;
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Explorer answered ${response.status}`);
    const body = await response.json();
    const page: RawLog[] = Array.isArray(body.result) ? body.result : [];
    for (const log of page) {
      const key = `${log.transactionHash}-${log.logIndex}`;
      if (seen.has(key)) continue;
      seen.add(key);
      logs.push(log);
    }
    if (page.length < PAGE_SIZE) break;
    const last = parseInt(page[page.length - 1].blockNumber, 16);
    if (last === fromBlock) break;
    fromBlock = last;
  }
  return logs.sort(
    (a, b) =>
      parseInt(a.blockNumber, 16) - parseInt(b.blockNumber, 16) ||
      parseInt(a.logIndex, 16) - parseInt(b.logIndex, 16)
  );
}

export function buildLendingIndex(logs: RawLog[]): LendingIndex {
  const lendings = new Map<string, Lending>();
  const tokens = new Map<string, LendingToken>();
  const requests = new Map<string, QuotaRequest>();

  for (const log of logs) {
    const topics = log.topics.filter((t): t is string => !!t) as [`0x${string}`, ...`0x${string}`[]];
    let event;
    try {
      event = decodeEventLog({ abi: EVENTS, data: log.data as `0x${string}`, topics });
    } catch {
      continue; // roles, upgrades and other events the tables do not use
    }
    const args = event.args as Record<string, any>;

    if (event.eventName === 'Lending') {
      const id = `0x${(args.nonce as bigint).toString(16)}`;
      lendings.set(id, {
        id,
        lender: (args.lender as string).toLowerCase(),
        amount: (args.amount as bigint).toString(),
        token: (args.token as string).toLowerCase(),
        currentAmount: (args.amount as bigint).toString(),
        interests: '0',
        paymentDue: (args.paymentDue as bigint).toString(),
        transactionHash: log.transactionHash,
        repaid: false,
        blockNumber: parseInt(log.blockNumber, 16),
      });
    } else if (event.eventName === 'Debt') {
      const lending = lendings.get(`0x${(args.nonce as bigint).toString(16)}`);
      if (!lending) continue;
      const interests = args.interests as bigint;
      lending.currentAmount = (BigInt(lending.currentAmount) - (args.amount as bigint) + interests).toString();
      lending.interests = (BigInt(lending.interests) + interests).toString();
    } else if (event.eventName === 'LendRepaid') {
      const lending = lendings.get(`0x${(args.nonce as bigint).toString(16)}`);
      if (lending) lending.repaid = true;
    } else if (event.eventName === 'TokenAdded') {
      const tokenAddress = (args.tokenAddress as string).toLowerCase();
      tokens.set(tokenAddress, { tokenAddress, symbol: SYMBOL_NOW[args.symbol] ?? args.symbol, name: args.name });
    } else if (event.eventName === 'UserQuotaIncreaseRequest') {
      const user = (args.recipent as string).toLowerCase();
      const id = `${user}-${args.index}`;
      if (requests.has(id)) continue;
      requests.set(id, {
        id,
        amount: (args.amount as bigint).toString(),
        successfulSigns: 0,
        signers: (args.signers as string[]).map((s) => s.toLowerCase()),
        signedBy: [],
        complete: false,
        user: { id: user },
      });
    } else if (event.eventName === 'UserQuotaSigned') {
      const request = requests.get(`${(args.recipent as string).toLowerCase()}-${args.index}`);
      if (!request) continue;
      request.signedBy.push((args.signer as string).toLowerCase());
      request.successfulSigns += 1;
      request.complete = request.successfulSigns >= 3;
    }
  }

  return {
    lendings: Array.from(lendings.values()).sort((a, b) => b.blockNumber - a.blockNumber),
    tokens: Array.from(tokens.values()),
    userQuotaRequests: Array.from(requests.values()),
  };
}

const cache = new Map<string, Promise<LendingIndex>>();

export function loadLendingIndex(chainId: number, address: string, force = false): Promise<LendingIndex> {
  const api = EXPLORER_APIS[chainId];
  if (!api) return Promise.resolve(EMPTY);
  const key = `${chainId}:${address.toLowerCase()}`;
  const cached = cache.get(key);
  if (cached && !force) return cached;
  const fresh = fetchLogs(api, address).then(buildLendingIndex);
  cache.set(key, fresh);
  fresh.catch(() => {
    if (cache.get(key) === fresh) cache.delete(key);
  });
  return fresh;
}
