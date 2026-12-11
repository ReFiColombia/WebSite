import { useLendingIndex } from './useLendingIndex';

enum LendStatus {
  ALL = 'all',
  REPAID = 'repaid',
  ACTIVE = 'active',
}

const PAGE_SIZE = 10;

function useGetAllLends(page: number, lendStatus: LendStatus) {
  const { data, loading, error, refetch } = useLendingIndex();
  const lendings = data?.lendings
    .filter((lend) => lendStatus === LendStatus.ALL || lend.repaid === (lendStatus === LendStatus.REPAID))
    .slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
  const result: any = lendings ? { lendings } : undefined;
  return { data: result, loading, error, refetch };
}

export { useGetAllLends, LendStatus, PAGE_SIZE };
