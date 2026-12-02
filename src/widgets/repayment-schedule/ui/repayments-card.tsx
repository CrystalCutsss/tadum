// Блок «Платежи» на главной (D-102, D-105, A-085): общий для всех лимитов — большая серая карточка с заголовком и до
// трёх вертикальных карточек платежей (вёрстка — по скриншоту Кирилла 2026-11-30). Сверху статус одним словом и дата
// («20 Nov», год — если не текущий), в углу круглая иконка статуса, внизу сумма. Выделенный взнос (просроченный, если
// есть, иначе ближайший) — тёмная RaysCard с лучами React Bits «Blurred Rays» (синие; у просроченного — тёплые) и кнопкой
// внизу: «Как оплатить» (D-104), у просроченного — «Написать нам». Остальные — белые карточки без обводки. Оплаченные —
// только в «Истории платежей» (панель); нажатие на карточку — детали с «Как оплатить» (D-104).
import { RiCalendarScheduleLine, RiErrorWarningLine, RiTimerFlashLine, RiWhatsappLine } from '@remixicon/react';
import { cn } from 'cn';
import { useEffect, useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { groupSchedule, type Installment, type RepaymentSchedule } from '@/entities/repayment';
import { countBucket, track } from '@/shared/analytics';
import { supportWhatsappUrl } from '@/shared/config';
import { Button, Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle, Icon, RaysCard, RiTimeLine } from '@/shared/ui';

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

  const openDetails = (i: Installment) => {
    track('repayment_details_opened', { status: i.status, source: 'home' });
    setView({ view: 'details', id: i.id, from: 'home' });
  };

  return (
    <section ref={ref} id="repayments" aria-labelledby={titleId} className="flex min-w-0 scroll-mt-4 flex-col gap-4 rounded-4xl bg-secondary p-7">
      {/* Кнопки «История платежей» на главной нет (Кирилл 2026-11-30). Без платежей заголовка блока нет — его роль берёт
          заголовок пустого состояния (Кирилл 2026-12-02). */}
      {first && (
        <h2 id={titleId} className="font-heading text-xl font-semibold">
          {t('home.payments.title')}
        </h2>
      )}
      {first ? (
        // Карточки равной ширины заполняют блок с равными отступами по краям, не уже 10 rem; не помещаются (Кирилл 2026-11-30) — ряд листается вбок, на компьютере и телефоне (Кирилл 2026-11-30).
        // Отступы ленты — под тень карточки.
        // Лента — до краёв серого блока, без обрезки внутри отступов; растягивается по высоте блока, чтобы низ карточек совпадал
        // с низом белого блока инструкции; сверху и снизу — место под тень подъёма на ховер, чтобы она не обрезалась. Отступы блока со всех сторон — 7 (Кирилл 2026-11-30: заголовки не упираются в скругления).
        <ul tabIndex={0} aria-labelledby={titleId} className="scrollbar-none md:scrollbar-thin -mx-7 -my-6 flex flex-1 snap-x snap-mandatory scroll-px-7 gap-3 overflow-x-auto px-7 py-6 outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
          {/* Все карточки — в одинаковых li: внутренние отступы карточки не входят в долю ширины (равная ширина, Кирилл
              2026-11-30). Карточки не уже 10 rem (на телефоне 15 rem); уже экрана в 1280 px блоки встают друг под другом (Кирилл 2026-11-30). */}
          <li className="flex min-h-64 min-w-60 flex-1 basis-0 snap-start md:min-w-40">
            <Featured item={first} company={company} onOpen={() => openDetails(first)} />
          </li>
          {rest.map((i) => (
            <li key={i.id} className="flex min-h-64 min-w-60 flex-1 basis-0 snap-start md:min-w-40">
              <Muted item={i} onOpen={() => openDetails(i)} />
            </li>
          ))}
        </ul>
      ) : (
        // Пустое состояние — по shadcn Empty (Кирилл 2026-12-02): иконка, заголовок, подзаголовок, без кнопок и ссылок.
        // Квадрат иконки — 40 px, как у шагов инструкции; фон белый, в тёмной теме — светло-серый, как у шагов на телефоне
        // (Кирилл 2026-12-02). Блок тянется по высоте соседа,
        // содержимое — по центру. На сером фоне блока muted-foreground не дотягивает до 4.5:1 — тон плитки.
        <Empty className="p-0 sm:min-h-64">
          <EmptyHeader>
            <EmptyMedia variant="icon" className="bg-card text-status-received dark:bg-foreground/15">
              <Icon icon={RiCalendarScheduleLine} />
            </EmptyMedia>
            <EmptyTitle className="text-lg font-semibold">
              <h2 id={titleId}>{t('home.payments.empty_title')}</h2>
            </EmptyTitle>
            <EmptyDescription className="text-on-tile-muted">{t('home.payments.empty')}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      )}
      <RepaymentPanel schedule={schedule} company={company} view={view} onViewChange={setView} />
    </section>
  );
}

/** Статус словом и дата сверху, иконка статуса в углу — квадрат, как в блоках документов (Кирилл 2026-11-30). */
function Head({ item, onRays }: { item: Installment; onRays: boolean }) {
  const { t } = useTranslation();
  const { shortDate } = useMoneyAndDate();
  const overdue = item.status === 'overdue';
  return (
    <span className="flex w-full items-start justify-between gap-2">
      <span className="flex flex-col gap-0.5 text-sm">
        <span className={cn('text-base font-semibold', onRays ? 'text-on-rays' : overdue ? 'text-status-rejected' : 'text-foreground')}>
          {t(overdue ? 'home.payments.status.overdue' : 'home.payments.status.upcoming')}
        </span>
        <span className={cn('whitespace-nowrap', onRays ? 'text-on-rays' : 'text-muted-foreground')}>
          <bdi>{shortDate(item.due_date)}</bdi>
        </span>
      </span>
      <span
        aria-hidden="true"
        className={cn(
          // Тот же квадрат иконки, что в инструкции «Как оформить покупку» и в документах, — разные только цвета.
          'flex size-10 shrink-0 items-center justify-center rounded-lg',
          onRays ? 'bg-on-rays/10 text-on-rays' : overdue ? 'bg-status-rejected-muted text-status-rejected' : 'bg-secondary text-foreground',
        )}
      >
        {/* Ближайший платёж (на тёмной карточке) — своя иконка, чтобы отличался от остальных (Кирилл 2026-11-30). */}
        <Icon icon={overdue ? RiErrorWarningLine : onRays ? RiTimerFlashLine : RiTimeLine} />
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
    <RaysCard tone={overdue ? 'overdue' : 'brand'} className="flex w-full flex-col gap-5 rounded-xl p-4 transition duration-base ease-standard hover:-translate-y-1 hover:shadow-xl">
      {/* Контраст текста держат затемнение верхней строки и маска лучей к низу внутри RaysCard (лучи идут от верха). */}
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
      className="flex w-full flex-col items-start justify-between rounded-xl bg-card p-4 pb-6 text-start text-card-foreground shadow-none outline-none transition duration-base ease-standard hover:-translate-y-1 hover:shadow-xl focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <Head item={item} onRays={false} />
      <BigMoney value={money(item)} />
    </button>
  );
}
