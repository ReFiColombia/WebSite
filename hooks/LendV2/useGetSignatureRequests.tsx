import { Address } from 'viem';
import { useLendingIndex } from './useLendingIndex';

// Requests where every given address is a signer, none of them has signed yet
// and the request is still open.
function useGetSignatureRequests(signers: Address[]) {
  const { data, loading, error, refetch } = useLendingIndex();
  const wanted = signers.map((s) => s.toLowerCase());
  const userQuotaRequests = data?.userQuotaRequests.filter(
    (request) =>
      !request.complete &&
      wanted.every((s) => request.signers.includes(s)) &&
      !wanted.some((s) => request.signedBy.includes(s))
  );
  const result: any = userQuotaRequests ? { userQuotaRequests } : undefined;
  return { data: result, loading, error, refetch };
}

export { useGetSignatureRequests };
