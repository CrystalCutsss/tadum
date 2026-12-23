import { RiCalendarScheduleLine } from '@remixicon/react';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { groupSchedule, overdueTotal, type Installment, type RepaymentSchedule } from '@/entities/repayment';
import { countBucket, track } from '@/shared/analytics';
import { Button, Card, Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle, Icon } from '@/shared/ui';

import { InstallmentRow, MoneyText, PaymentAction, useDueSoon, useMoneyAndDate } from './parts';
import { RepaymentPanel, type PanelView } from './repayment-panel';

export interface RepaymentsCardProps {
  schedule: RepaymentSchedule;
  initialCase?: string | undefined;
  renderPurchase?: (id: string) => ReactNode;
  /** Название компании на языке интерфейса — в готовый текст WhatsApp. */
  company: string;
}

function initialPaymentView(initialCase: string | undefined, groups: ReturnType<typeof groupSchedule>): PanelView | null {
  if (initialCase === 'full') return { view: 'history' };
  if (initialCase === 'linked_purchase') {
    const item = groups.overdue[0];
    return item ? { view: 'purchase', id: item.id, from: 'history' } : null;
  }
  if (initialCase !== 'upcoming' && initialCase !== 'paid' && initialCase !== 'overdue') return null;
  const item = groups[initialCase][0];
  return item ? { view: 'details', id: item.id, from: initialCase === 'paid' ? 'history' : 'home' } : null;
}

export function RepaymentsCard({ schedule, initialCase, company, renderPurchase }: RepaymentsCardProps) {
  const { t } = useTranslation();
  const { money } = useMoneyAndDate();
  const titleId = useId();
  const ref = useRef<HTMLDivElement>(null);
  const groups = groupSchedule(schedule.installments);
  const dueSoon = useDueSoon(groups.home);
  const [view, setView] = useState<PanelView | null>(() => initialPaymentView(initialCase, groups));
  const first = groups.home[0];
  const hasOverdue = groups.overdue.length > 0;

  // repayments_viewed — один раз, когда блок попал в область видимости.
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return undefined;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return;
      track('repayments_viewed', { upcoming_count_bucket: countBucket(groups.upcoming.length), has_overdue: hasOverdue });
      observer.disconnect();
    });
    observer.observe(el);
    return () => observer.disconnect();
    // Одно событие на показ блока.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openDetails = (i: Installment) => {
    track('repayment_details_opened', { status: i.status, source: 'home' });
    setView({ view: 'details', id: i.id, from: 'home' });
  };

  return (
    <div
      ref={ref}
      role="region"
      id="repayments"
      aria-labelledby={titleId}
      className="@container flex min-w-0 scroll-mt-4 flex-col gap-3"
    >
      <div className="flex min-h-8 items-center justify-between gap-2">
        <h2 id={titleId} className="font-heading text-xl font-semibold">{t('home.payments.title')}</h2>
        {schedule.installments.length > groups.home.length && (
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              track('repayment_history_opened', { has_overdue: hasOverdue });
              setView({ view: 'history' });
            }}
          >
            {t('purchases.view_all')}
          </Button>
        )}
      </div>
      <Card className={`min-w-0 gap-2 border border-border ring-0 ${first ? 'home-list-geometry p-(--home-list-inset)' : 'px-5 py-8 md:px-7 md:py-6'}`}>
        {groups.overdue.length > 1 && (
          <div
            role="status"
            className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 rounded-(--home-list-hover-radius) bg-destructive/10 p-3 text-foreground"
          >
            <span className="text-sm">{t('repayments.overdue_total')}</span>
            <span className="text-base font-semibold tabular-nums">
              <MoneyText value={money(overdueTotal(groups.overdue))} />
            </span>
          </div>
        )}
        {first ? (
          <ul>
            {groups.home.map((item) => (
              <InstallmentRow
                key={item.id}
                item={item}
                dueSoon={dueSoon(item)}
                onOpen={() => openDetails(item)}
                action={(item.status === 'overdue' || item.id === groups.upcoming[0]?.id) && <PaymentAction item={item} company={company} compact />}
              />
            ))}
          </ul>
        ) : (
          <Empty className="p-0 sm:min-h-64">
            <EmptyHeader>
              <EmptyMedia variant="icon" className="bg-status-received-muted text-status-received">
                <Icon icon={RiCalendarScheduleLine} />
              </EmptyMedia>
              <EmptyTitle className="text-lg font-semibold">
                <h3>{t(groups.paid.length ? 'purchases.all_paid_title' : 'home.payments.empty_title')}</h3>
              </EmptyTitle>
              <EmptyDescription>{t(groups.paid.length ? 'purchases.all_paid_hint' : 'home.payments.empty')}</EmptyDescription>
            </EmptyHeader>
          </Empty>
        )}
      </Card>
      <RepaymentPanel
        {...(renderPurchase && { renderPurchase })}
        schedule={schedule}
        company={company}
        view={view}
        onViewChange={setView}
      />
    </div>
  );
}
