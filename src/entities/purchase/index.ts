import { infiniteQueryOptions, queryOptions, useMutation, useQueryClient } from '@tanstack/react-query';

import { getApi, type Deal, type PurchaseDocumentKind } from '@/shared/api';
import { STATUS_POLL_INTERVAL_MS } from '@/shared/config';

export const purchasePages = infiniteQueryOptions({
  queryKey: ['deals', 'pages'],
  initialPageParam: null as string | null,
  queryFn: async ({ pageParam }) => (await getApi()).deals.page(pageParam),
  getNextPageParam: (page) => page.next_cursor ?? undefined,
  refetchInterval: STATUS_POLL_INTERVAL_MS,
});

export const purchaseDetails = (id: string) =>
  queryOptions({
    queryKey: ['deals', 'details', id],
    queryFn: async () => (await getApi()).deals.get(id),
    refetchInterval: STATUS_POLL_INTERVAL_MS,
  });

export function usePurchaseMutation(id?: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (file: File) => {
      const { deals } = await getApi();
      return id ? deals.uploadOrder(id, file) : deals.create(file);
    },
    onSuccess: async (deal) => {
      client.setQueryData(purchaseDetails(deal.id).queryKey, deal);
      await client.invalidateQueries({ queryKey: ['deals'] });
    },
  });
}

export function isPastPurchase(deal: Deal) {
  return deal.purchase_stage === 'cancelled' || (deal.purchase_stage === 'completed' && deal.outstanding.amount_minor === 0);
}

export const purchaseDocumentQuery = (id: string, kind: PurchaseDocumentKind) =>
  queryOptions({
    queryKey: ['deals', 'document', id, kind],
    queryFn: async () => (await getApi()).deals.document(id, kind),
    gcTime: 0,
  });
