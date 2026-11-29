// Блок «Платежи» на главной (D-102, D-105): общий для всех лимитов; до трёх вертикальных карточек — выделена одна
// (просроченная, если есть, иначе ближайшая будущая) синей металлической карточкой, остальные приглушены. Оплаченные —
// только в «Истории платежей» (панель); нажатие на взнос — детали с «Как оплатить» (D-104).
import { RiWhatsappLine } from '@remixicon/react';
import { useEffect, useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { groupSchedule, type Installment, type RepaymentSchedule } from '@/entities/repayment';
import { countBucket, track } from '@/shared/analytics';
import { supportWhatsappUrl } from '@/shared/config';
import { Button, Icon, MetalCard } from '@/shared/ui';

import { MoneyText, OverdueBadge, useDueText, useMoneyAndDate } from './parts';
import { RepaymentPanel, type PanelView } from './repayment-panel';

export interface RepaymentsCardProps {
  schedule: RepaymentSchedule;
  /** Название компании на языке интерфейса — в готовый текст WhatsApp. */
  company: string;
}

export function RepaymentsCard({ schedule, company }: RepaymentsCardProps) {
  const { t } = useTranslation();
  const titleId = useId();
  const ref = useRef<HTMLElement>(null);
  const [view, setView] = useState<PanelView | null>(null);
  const groups = groupSchedule(schedule.installments);
  const [first, ...rest] = groups.home;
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

  const openHistory = () => {
    track('repayment_history_opened', { has_overdue: hasOverdue });
    setView({ view: 'history' });
  };
  const openDetails = (i: Installment) => {
    track('repayment_details_opened', { status: i.status, source: 'home' });
    setView({ view: 'details', id: i.id, from: 'home' });
  };

  return (
    <section ref={ref} id="repayments" aria-labelledby={titleId} className="flex h-full min-w-0 scroll-mt-4 flex-col gap-4 rounded-xl border bg-card p-4 text-card-foreground md:p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 id={titleId} className="text-base font-semibold">
          {t('home.payments.title')}
        </h2>
        {schedule.installments.length > 0 ? (
          <Button type="button" variant="ghost" className="-me-2 min-h-11 shrink-0 px-2" onClick={openHistory}>
            {t('repayments.history')}
          </Button>
        ) : null}
      </div>
      {first ? (
        // Вертикальные карточки в ряд (решение Кирилла 2026-11-29); на узком экране ряд прокручивается вбок.
        // Отступы ленты — под тень металлической карточки (overflow иначе её обрезает).
        <ul tabIndex={0} aria-labelledby={titleId} className="scrollbar-none md:scrollbar-thin -m-3 flex snap-x snap-mandatory scroll-px-3 gap-3 overflow-x-auto p-3 pb-5 outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
          <li className="flex h-60 min-w-40 flex-1 snap-start">
            <Featured item={first} company={company} onOpen={() => openDetails(first)} />
          </li>
          {rest.map((i) => (
            <li key={i.id} className="flex h-60 min-w-36 flex-1 snap-start">
              <Muted item={i} onOpen={() => openDetails(i)} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">{t('home.payments.empty')}</p>
      )}
      <RepaymentPanel schedule={schedule} company={company} view={view} onViewChange={setView} />
    </section>
  );
}

/**
 * Выделенный взнос (D-105): просроченный, если есть, иначе ближайший — синяя металлическая карточка с бликами,
 * как бывшая карточка лимита; у просроченного — метка и «Написать нам».
 */
function Featured({ item, company, onOpen }: { item: Installment; company: string; onOpen: () => void }) {
  const { t } = useTranslation();
  const { money, date } = useMoneyAndDate();
  const due = useDueText();
  const overdue = item.status === 'overdue';
  return (
    <MetalCard className="flex w-full flex-col justify-between gap-3 p-4">
      <button type="button" onClick={onOpen} className="flex flex-col items-start gap-2 rounded-md text-start outline-none">
        {overdue ? <OverdueBadge /> : <span className="text-xs font-medium text-primary-foreground">{t('repayments.next')}</span>}
        <span className="text-xl font-medium tabular-nums">
          <MoneyText value={money(item)} />
        </span>
        <span className="text-xs text-primary-foreground">
          <bdi>{date(item.due_date)}</bdi>
        </span>
        <span className="text-xs text-primary-foreground">{due(item)}</span>
        <span className="line-clamp-2 text-xs text-primary-foreground">
          <bdi>{item.supplier_name}</bdi>
        </span>
      </button>
      {overdue ? (
        <Button asChild size="sm" variant="secondary" className="min-h-11 self-stretch">
          <a
            href={supportWhatsappUrl(t('support.prefill.repayment', { reference: item.reference, company }))}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => track('repayment_overdue_contact_clicked', {})}
          >
            <Icon icon={RiWhatsappLine} data-icon="inline-start" />
            {t('home.manager.cta')}
          </a>
        </Button>
      ) : null}
    </MetalCard>
  );
}

/** Остальные взносы — менее активные карточки: та же информация, мельче и без акцента. */
function Muted({ item, onOpen }: { item: Installment; onOpen: () => void }) {
  const { money, date } = useMoneyAndDate();
  const due = useDueText();
  const overdue = item.status === 'overdue';
  return (
    <button
      type="button"
      onClick={onOpen}
      className="flex w-full flex-col items-start gap-2 rounded-lg border p-4 text-start outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      {overdue ? <OverdueBadge /> : null}
      <span className="text-lg tabular-nums text-muted-foreground">
        <MoneyText value={money(item)} />
      </span>
      <span className="text-xs">
        <bdi>{date(item.due_date)}</bdi>
      </span>
      <span className={overdue ? 'text-xs font-medium text-status-rejected' : 'text-xs text-muted-foreground'}>{due(item)}</span>
      <span className="line-clamp-2 text-xs text-muted-foreground">
        <bdi>{item.supplier_name}</bdi>
      </span>
    </button>
  );
}
