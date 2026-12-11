import { useCallback, useEffect, useState } from 'react';
import { LendingIndex, loadLendingIndex } from '@/lib/lendingIndex';
import { useNetworkContractV2 } from './useNetworkContract';

// Same shape the tables used with the subgraph client: data, loading, error
// and refetch.
export function useLendingIndex() {
  const { lendAddress, chainId } = useNetworkContractV2();
  const [data, setData] = useState<LendingIndex | undefined>(undefined);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | undefined>(undefined);

  const load = useCallback(
    (force: boolean) => {
      let active = true;
      setLoading(true);
      loadLendingIndex(chainId, lendAddress, force)
        .then((index) => {
          if (!active) return;
          setData(index);
          setError(undefined);
        })
        .catch((e) => active && setError(e instanceof Error ? e : new Error(String(e))))
        .finally(() => active && setLoading(false));
      return () => {
        active = false;
      };
    },
    [chainId, lendAddress]
  );

  useEffect(() => load(false), [load]);

  const refetch = useCallback(() => {
    load(true);
  }, [load]);

  return { data, loading, error, refetch };
}
