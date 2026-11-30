// /c/home — главная активного клиента (D-098…D-105, бриф TD-002 §12b, SC-07): сверху слайдер лимитов (по одному на
// заявку) — по центру, без карточки, с «Новой покупкой»; ниже два блока равной ширины: «Покупки» текущего лимита и
// «Платежи», общие для всех лимитов. Доступна, если хотя бы один лимит активен (или отменён после активации); остальных
// гард маршрута ведёт в «Заявку». Статус, лимиты, сделки и платежи опрашиваются (D-035), смена статуса при открытом экране — тост (D-034), баннера нет (A-083).
import { useQuery } from '@tanstack/react-query';
import { Navigate } from '@tanstack/react-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { applicationQuery, companyQuery, statusMemory } from '@/entities/application';
import { dealsQuery, homeLimits, limitsQuery } from '@/entities/limit';
import { repaymentScheduleQuery } from '@/entities/repayment';
import { track, usedShareBucket } from '@/shared/analytics';
import { useStatusPolling, type ClientStatus } from '@/shared/api';
import { formatDateLong, isLanguage } from '@/shared/i18n';
import { Button, Skeleton, toast } from '@/shared/ui';
import { LimitActions, LimitCarousel, LimitOverview } from '@/widgets/application-stage';
import { LoadError } from '@/widgets/cabinet-shell';
import { PurchasesBlock } from '@/widgets/client-home';
import { RepaymentsCard } from '@/widgets/repayment-schedule';
import { SupportBar } from '@/widgets/support-bar';

/**
 * Смена статуса при открытом экране — тост (D-034). Баннера «Со времени последнего визита» на главной нет (решение
 * Кирилла 2026-11-29, A-083): статус при входе отмечается увиденным.
 */
function useStatusChangeToast(status: ClientStatus | undefined) {
  const { t } = useTranslation();
  const opened = useRef<ClientStatus | null>(null);
  useEffect(() => {
    if (!status) return;
    const before = opened.current;
    opened.current = status;
    if (before !== null && before !== status) {
      toast(t('status.updated'));
      track('status_changed_while_open', { from: before, to: status });
    }
    statusMemory.seen(status);
  }, [status, t]);
}

export function ClientHome() {
  const { t, i18n } = useTranslation();
  const lang = isLanguage(i18n.language) ? i18n.language : 'en';
  const app = useStatusPolling(applicationQuery);
  const limits = useStatusPolling(limitsQuery);
  const deals = useStatusPolling(dealsQuery);
  const company = useQuery(companyQuery);
  const repayments = useStatusPolling(repaymentScheduleQuery);
  const status = app.data?.client_status;
  useStatusChangeToast(status);
  const shown = homeLimits(limits.data);
  // Текущий слайд — по умолчанию лимит текущей (последней) заявки.
  const [picked, setPicked] = useState<number | null>(null);
  const active = Math.min(picked ?? shown.length - 1, Math.max(shown.length - 1, 0));
  const lim = shown[active];
  const onActiveChange = useCallback((i: number) => setPicked(i), []);

  useEffect(() => {
    if (!status || !lim) return;
    track('screen_viewed', {
      screen_id: 'client.home',
      status,
      limit_status: lim.status,
      ...(lim.status === 'active' ? { used_share_bucket: usedShareBucket(lim.used, lim.approved) } : {}),
    });
    // Один просмотр на статус заявки: опрос и листание лимитов не плодят события.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, Boolean(lim)]);

  if (app.isError || limits.isError) {
    const retry = app.isError ? app.refetch : limits.refetch;
    return <LoadError onRetry={() => void retry()} support={<SupportBar context="error" />} />;
  }
  if (!app.data || limits.isPending) {
    return (
      <div className="flex flex-col gap-4" role="status" aria-busy="true">
        <span className="sr-only">{t('common.loading')}</span>
        <Skeleton className="mx-auto h-56 w-full max-w-md rounded-xl" />
        <div className="grid gap-4 md:grid-cols-2">
          <Skeleton className="h-48 w-full rounded-xl" />
          <Skeleton className="h-48 w-full rounded-xl" />
        </div>
      </div>
    );
  }
  // Ни одного лимита главной (гард маршрута это уже проверил при входе) — в «Заявку».
  if (!lim) return <Navigate to="/c/documents" replace />;

  const companyName = (i18n.language === 'ar' ? company.data?.name_ar : undefined) ?? company.data?.name ?? '';
  const slides = shown.map((l) => ({
    key: l.id,
    node: (
      <LimitOverview
        limit={l}
        updatedAt={limits.dataUpdatedAt}
        caption={shown.length > 1 && l.activated_at ? t('home.limit.application', { date: formatDateLong(l.activated_at, lang) }) : undefined}
      />
    ),
  }));
  const limitDeals = (deals.data ?? []).filter((d) => d.application_id === lim.application_id);

  return (
    <div className="flex flex-col gap-6">
      <h1 className="sr-only">{t('nav.home')}</h1>
      <LimitCarousel slides={slides} initialIndex={shown.length - 1} onActiveChange={onActiveChange} />
      {/* Кнопка — под карточкой лимита, для лимита, выбранного в слайдере (Кирилл 2026-11-30). */}
      <LimitActions key={lim.id} limit={lim} company={companyName} />
      {/* «Покупки» — текущего лимита, «Платежи» — общие для всех лимитов (D-105); равной ширины, на телефоне друг под другом. */}
      <div className="grid gap-4 md:grid-cols-2">
        {deals.data ? <PurchasesBlock deals={limitDeals} /> : <Skeleton className="h-48 w-full rounded-xl" />}
        {repayments.data ? (
          <RepaymentsCard schedule={repayments.data} company={companyName} />
        ) : repayments.isError ? (
          <div className="flex items-center justify-between gap-3 rounded-xl border p-4 text-sm">
            <span>{t('common.load_error')}</span>
            <Button type="button" variant="outline" className="min-h-11" onClick={() => void repayments.refetch()}>
              {t('common.retry')}
            </Button>
          </div>
        ) : (
          <Skeleton className="h-48 w-full rounded-xl" />
        )}
      </div>
    </div>
  );
}
