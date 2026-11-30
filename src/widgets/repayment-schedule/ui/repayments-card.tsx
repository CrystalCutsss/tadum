// Блок «Платежи» на главной (D-102, D-105, A-085): общий для всех лимитов — большая серая карточка с заголовком и до
// трёх вертикальных карточек платежей (вёрстка — по скриншоту Кирилла 2026-11-30). Сверху статус одним словом и дата
// («20 Nov», год — если не текущий), в углу круглая иконка статуса, внизу сумма. Выделенный взнос (просроченный, если
// есть, иначе ближайший) — тёмная RaysCard с лучами React Bits «Blurred Rays» (синие; у просроченного — тёплые) и кнопкой
// внизу: «Как оплатить» (D-104), у просроченного — «Написать нам». Остальные — белые карточки без обводки. Оплаченные —
// только в «Истории платежей» (панель); нажатие на карточку — детали с «Как оплатить» (D-104).
import { RiErrorWarningLine, RiWhatsappLine } from '@remixicon/react';
import { cn } from 'cn';
import { useEffect, useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { groupSchedule, type Installment, type RepaymentSchedule } from '@/entities/repayment';
import { countBucket, track } from '@/shared/analytics';
import { supportWhatsappUrl } from '@/shared/config';
import { Button, Icon, RaysCard, RiTimeLine } from '@/shared/ui';

import { BigMoney, useMoneyAndDate } from './parts';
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
    <section ref={ref} id="repayments" aria-labelledby={titleId} className="flex min-w-0 scroll-mt-4 flex-col gap-4 rounded-2xl bg-secondary p-5 md:p-6">
      <div className="flex min-h-11 items-center justify-between gap-3">
        <h2 id={titleId} className="font-heading text-xl font-semibold">
          {t('home.payments.title')}
        </h2>
        {schedule.installments.length > 0 ? (
          <Button type="button" variant="outline" className="min-h-11 shrink-0" onClick={openHistory}>
            {t('repayments.history')}
          </Button>
        ) : null}
      </div>
      {first ? (
        // Карточки фиксированной ширины; не помещаются — ряд листается вбок, на компьютере и телефоне (Кирилл 2026-11-30).
        // Отступы ленты — под тень карточки.
        <ul tabIndex={0} aria-labelledby={titleId} className="scrollbar-none md:scrollbar-thin -m-3 flex snap-x snap-mandatory scroll-px-3 gap-3 overflow-x-auto p-3 pb-5 outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
          <Featured item={first} company={company} onOpen={() => openDetails(first)} />
          {rest.map((i) => (
            <li key={i.id} className="flex h-75 w-44 shrink-0 snap-start">
              <Muted item={i} onOpen={() => openDetails(i)} />
            </li>
          ))}
        </ul>
      ) : (
        // На сером фоне блока muted-foreground не дотягивает до 4.5:1 — тон плитки.
        <p className="text-sm text-on-tile-muted">{t('home.payments.empty')}</p>
      )}
      <RepaymentPanel schedule={schedule} company={company} view={view} onViewChange={setView} />
    </section>
  );
}

/** Статус словом и дата сверху, иконка статуса в углу (Кирилл 2026-11-30: иконки — под статусы). */
function Head({ item, onRays }: { item: Installment; onRays: boolean }) {
  const { t } = useTranslation();
  const { shortDate } = useMoneyAndDate();
  const overdue = item.status === 'overdue';
  return (
    <span className="flex w-full items-start justify-between gap-2">
      <span className="flex flex-col gap-0.5 text-sm">
        <span className={cn('font-medium', onRays ? 'text-on-rays' : overdue ? 'text-status-rejected' : 'text-foreground')}>
          {t(overdue ? 'home.payments.status.overdue' : 'home.payments.status.upcoming')}
        </span>
        <span className={cn('whitespace-nowrap', onRays ? 'text-on-rays-muted' : 'text-muted-foreground')}>
          <bdi>{shortDate(item.due_date)}</bdi>
        </span>
      </span>
      <span
        aria-hidden="true"
        className={cn(
          'flex size-9 shrink-0 items-center justify-center rounded-full',
          onRays ? 'bg-on-rays/15 text-on-rays' : overdue ? 'bg-status-rejected-muted text-status-rejected' : 'bg-secondary text-foreground',
        )}
      >
        <Icon icon={overdue ? RiErrorWarningLine : RiTimeLine} className="size-4" />
      </span>
    </span>
  );
}

/**
 * Выделенный взнос: просроченный, если есть, иначе ближайший — тёмная карточка с лучами; внизу сумма и кнопка
 * «Как оплатить» (D-104), у просроченного — «Написать нам» (решение Кирилла 2026-11-30).
 */
function Featured({ item, company, onOpen }: { item: Installment; company: string; onOpen: () => void }) {
  const { t } = useTranslation();
  const { money } = useMoneyAndDate();
  const overdue = item.status === 'overdue';
  return (
    <RaysCard as="li" tone={overdue ? 'overdue' : 'brand'} className="flex h-75 w-52 shrink-0 snap-start flex-col gap-3 p-4">
      {/* Текст — в верхней и нижней зонах карточки: лучи горят в средней полосе (контраст белого — там, где текст). */}
      <button type="button" onClick={onOpen} className="flex flex-1 flex-col items-start justify-between rounded-md text-start outline-none">
        <Head item={item} onRays />
        <BigMoney value={money(item)} className="text-on-rays" />
      </button>
      <Button asChild variant="inverse" className="min-h-11 w-full">
        {overdue ? (
          <a
            href={supportWhatsappUrl(t('support.prefill.repayment', { reference: item.reference, company }))}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => track('repayment_overdue_contact_clicked', {})}
          >
            <Icon icon={RiWhatsappLine} data-icon="inline-start" />
            {t('home.manager.cta')}
          </a>
        ) : (
          <a
            href={supportWhatsappUrl(t('support.prefill.repayment_pay', { reference: item.reference, company }))}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => track('repayment_pay_clicked', { status: 'upcoming' })}
          >
            {t('repayments.how_to_pay.cta')}
          </a>
        )}
      </Button>
    </RaysCard>
  );
}

/** Остальные взносы — белые карточки без обводки: статус и дата сверху, сумма внизу; нажатие открывает детали. */
function Muted({ item, onOpen }: { item: Installment; onOpen: () => void }) {
  const { money } = useMoneyAndDate();
  return (
    <button
      type="button"
      onClick={onOpen}
      className="flex w-full flex-col items-start justify-between rounded-2xl bg-card p-4 text-start text-card-foreground outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <Head item={item} onRays={false} />
      <BigMoney value={money(item)} />
    </button>
  );
}
