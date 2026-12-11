import { useLendingIndex } from './useLendingIndex';

function useGetTokens() {
  const { data, loading, error, refetch } = useLendingIndex();
  const result: any = data ? { tokens: data.tokens } : undefined;
  return { data: result, loading, error, refetch };
}

export { useGetTokens };
