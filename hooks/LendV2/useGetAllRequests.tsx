import { PAGE_SIZE } from './useGetAllLends';
import { useLendingIndex } from './useLendingIndex';

enum RequestStatus {
  ALL = 'all',
  PENDING = 'pending',
  COMPLETED = 'completed',
}

// Quota requests, newest first.
function useGetAllRequests(page: number, status: RequestStatus) {
  const { data, loading, error, refetch } = useLendingIndex();
  const userQuotaRequests = data?.userQuotaRequests
    .filter((request) => status === RequestStatus.ALL || request.complete === (status === RequestStatus.COMPLETED))
    .slice()
    .reverse()
    .slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
  return { data: userQuotaRequests ? { userQuotaRequests } : undefined, loading, error, refetch };
}

export { useGetAllRequests, RequestStatus };
