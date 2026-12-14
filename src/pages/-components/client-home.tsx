import { RiLockLine, RiWhatsappLine } from '@remixicon/react';
import { useQuery } from '@tanstack/react-query';
import { Navigate } from '@tanstack/react-router';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { applicationQuery, companyQuery, statusMemory } from '@/entities/application';
import { homeLimits, limitsQuery } from '@/entities/limit';
import { repaymentScheduleQuery } from '@/entities/repayment';
import { track, usedShareBucket } from '@/shared/analytics';
import { useStatusPolling, type ClientStatus } from '@/shared/api';
import { supportWhatsappUrl } from '@/shared/config';
import { dismissInitialHomePreview, getInitialHomePreviewCase, useMediaQuery } from '@/shared/lib';
import { Alert, AlertDescription, Button, Empty, EmptyHeader, EmptyMedia, EmptyTitle, GlassBackdrop, Icon, Skeleton, toast } from '@/shared/ui';
import { LimitOverview } from '@/widgets/application-stage';
import { LoadError } from '@/widgets/cabinet-shell';
import { BlockState, PurchaseDetailsContent, Purchases } from '@/widgets/client-home';
import { RepaymentsCard } from '@/widgets/repayment-schedule';
import { SupportBar } from '@/widgets/support-bar';
import { AuthLayout } from './auth-layout';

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
  const app = useStatusPolling(applicationQuery);
  const limits = useStatusPolling(limitsQuery);
  const company = useQuery(companyQuery);
  const repayments = useStatusPolling(repaymentScheduleQuery);
  const desktop = useMediaQuery('(min-width: 80rem)');
  const [initialCase] = useState(getInitialHomePreviewCase);
  useEffect(() => { dismissInitialHomePreview(); }, []);
  const status = app.data?.client_status;
  useStatusChangeToast(status);
  const shown = homeLimits(limits.data);
  // Слайдер лимитов пока убран (Кирилл 2026-11-30, A-084): главная показывает лимит текущей (последней) заявки.
  const blocked = app.data?.account_blocked === true;
  const lim = blocked ? limits.data?.find((item) => item.id === app.data?.limit_id) : shown[shown.length - 1];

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

  const companyName = (i18n.language === 'ar' ? company.data?.name_ar : undefined) ?? company.data?.name ?? '';
  const overdue = repayments.data?.installments.filter((item) => item.status === 'overdue') ?? [];
  const paymentError = <BlockState block="payments" retry={() => void repayments.refetch()} />;
  if (blocked && !overdue.length) {
    if (repayments.isError) return <AuthLayout>{paymentError}</AuthLayout>;
    if (!repayments.data) return <AuthLayout><BlockState block="payments" /></AuthLayout>;
    return (
      <AuthLayout>
        <Empty className="flex-none p-0">
          <EmptyHeader>
            <EmptyMedia variant="icon" className="bg-status-received-muted text-status-received">
              <Icon icon={RiLockLine} />
            </EmptyMedia>
            <EmptyTitle><h1>{t('purchases.blocked')}</h1></EmptyTitle>
          </EmptyHeader>
          <Button asChild size="lg">
            <a href={supportWhatsappUrl()} target="_blank" rel="noopener noreferrer">
              <Icon icon={RiWhatsappLine} data-icon="inline-start" />
              {t('application.cancelled.contact')}
            </a>
          </Button>
        </Empty>
      </AuthLayout>
    );
  }
  if (app.isError || limits.isError) {
    const retry = app.isError ? app.refetch : limits.refetch;
    return <LoadError onRetry={() => void retry()} support={<SupportBar context="error" />} />;
  }
  if (!app.data || limits.isPending) {
    return (
      <div className="flex flex-col gap-8 sm:gap-10" role="status" aria-busy="true">
        <span className="sr-only">{t('common.loading')}</span>
        <Skeleton className="mx-auto h-56 w-full max-w-md rounded-xl" />
        <div className="@container/home grid gap-x-6 gap-y-8 sm:gap-y-10 xl:grid-cols-3">
          <div className="xl:order-2">
            <BlockState block="payments" />
          </div>
          <div className="xl:col-span-2">
            <BlockState block="purchases" />
          </div>
        </div>
      </div>
    );
  }
  // Ни одного лимита главной (гард маршрута это уже проверил при входе) — в «Заявку».
  if (!blocked && !lim) return <Navigate to="/c/documents" replace />;

  const paymentsBlock = (
    <div key="payments" className="min-w-0">
      {repayments.isError ? (
        paymentError
      ) : repayments.data ? (
        <RepaymentsCard schedule={repayments.data} company={companyName} initialCase={initialCase} renderPurchase={(id) => <PurchaseDetailsContent id={id} />} />
      ) : (
        <BlockState block="payments" />
      )}
    </div>
  );
  const purchasesBlock = (
    <div key="purchases" className="min-w-0 xl:col-span-2">
      <Purchases readOnly={blocked} initialCase={initialCase} />
    </div>
  );
  return (
    <div className="flex flex-col gap-8 sm:gap-10">
      <h1 className="sr-only">{t('nav.home')}</h1>
      {lim && <GlassBackdrop className="flex flex-col gap-4 rounded-4xl p-6 sm:p-8">
        <LimitOverview
          limit={lim}
          company={companyName}
          updatedAt={limits.dataUpdatedAt}
          purchaseUnavailable={blocked || !repayments.data || repayments.isError || overdue.length > 0}
          purchaseInitiallyOpen={initialCase === 'new_purchase'}
        />
        {overdue.length > 0 && (
          <Alert role="status" className="w-fit max-w-full self-center rounded-2xl border-0 bg-card/85 py-2 text-center">
            <AlertDescription className="text-card-foreground">{t('purchases.overdue_notice')}</AlertDescription>
          </Alert>
        )}
      </GlassBackdrop>}
      <div className="@container/home grid items-start gap-x-6 gap-y-8 sm:gap-y-10 xl:grid-cols-3">
        {desktop ? [purchasesBlock, paymentsBlock] : [paymentsBlock, purchasesBlock]}
      </div>
    </div>
  );
}
