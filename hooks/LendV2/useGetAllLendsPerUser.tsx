import { LendStatus, PAGE_SIZE } from './useGetAllLends';
import { useLendingIndex } from './useLendingIndex';

function useGetAllLendsPerUser(page: number, lender: string | undefined, lendStatus: LendStatus) {
  const { data, loading, error, refetch } = useLendingIndex();
  const search = (lender ?? '').toLowerCase();
  const lendings = data?.lendings
    .filter((lend) => lend.lender.includes(search))
    .filter((lend) => lendStatus === LendStatus.ALL || lend.repaid === (lendStatus === LendStatus.REPAID))
    .slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
  const result: any = lendings ? { lendings } : undefined;
  return { data: result, loading, error, refetch };
}

export { useGetAllLendsPerUser };
