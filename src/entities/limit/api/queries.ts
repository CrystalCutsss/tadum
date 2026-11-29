// Лимит текущей заявки через LimitPort. До одобрения лимита нет — порт отвечает NotFound, здесь это null.
import { queryOptions } from '@tanstack/react-query';

import { NotFound, getApi, type Deal, type Limit } from '@/shared/api';

export const limitQuery = queryOptions({
  queryKey: ['limit', 'current'],
  queryFn: async (): Promise<Limit | null> => {
    try {
      return await (await getApi()).limit.get();
    } catch (e) {
      if (e instanceof NotFound) return null;
      throw e;
    }
  },
});

/** Все лимиты компании, от старых к новым (D-105): главная листает их. */
export const limitsQuery = queryOptions({
  queryKey: ['limit', 'list'],
  queryFn: async (): Promise<Limit[]> => (await getApi()).limit.list(),
});

/** Сделки клиента по всем заявкам компании (D-105): покупки текущего лимита — по application_id. */
export const dealsQuery = queryOptions({
  queryKey: ['deals', 'list'],
  queryFn: async (): Promise<Deal[]> => (await getApi()).deals.list(),
});
