// Общие части графика платежей (D-102): сумма, дата и срок взноса, метка «Срок платежа прошёл», строка списка.
import { RiArrowRightSLine, RiErrorWarningLine } from '@remixicon/react';
import { cn } from 'cn';
import { Fragment } from 'react';
import { useTranslation } from 'react-i18next';

import { daysUntil, type Installment } from '@/entities/repayment';
import { formatDateLong, formatDateShort, formatMoney, isLanguage } from '@/shared/i18n';
import { useNow } from '@/shared/lib';
import { Icon, Ltr } from '@/shared/ui';

const MINUTE = 60_000;
const NBSP = '\u00a0';

/** Сумма с валютой: от направления строки изолируется только число — в AR «10,000 ر.س», как у карточки лимита. */
export function MoneyText({ value }: { value: string }) {
  return (
    <>
      {value.split(NBSP).map((part, i) => (
        <Fragment key={part}>
          {i > 0 ? NBSP : null}
          {/\d/.test(part) ? <Ltr>{part}</Ltr> : part}
        </Fragment>
      ))}
    </>
  );
}

/** Крупная сумма карточки платежа: валюта мелко сверху сбоку (EN до числа, AR после), число крупно (Кирилл 2026-11-30). */
export function BigMoney({ value, className }: { value: string; className?: string }) {
  return (
    <span className={cn('flex items-start gap-1 tabular-nums', className)}>
      {value.split(NBSP).map((part) =>
        /\d/.test(part) ? (
          <span key={part} className="text-3xl leading-none font-medium">
            <Ltr>{part}</Ltr>
          </span>
        ) : (
          <span key={part} className="mt-0.5 text-xs leading-none opacity-75">
            {part}
          </span>
        ),
      )}
    </span>
  );
}

export function useMoneyAndDate() {
  const { i18n } = useTranslation();
  const lang = isLanguage(i18n.language) ? i18n.language : 'en';
  return {
    money: (i: Pick<Installment, 'amount'>) => formatMoney(i.amount.amount_minor / 100, lang, { cents: true }),
    date: (iso: string) => formatDateLong(iso, lang),
    /** Дата на карточках главной: «20 Nov», год — только если не текущий (Кирилл 2026-11-30). */
    shortDate: (iso: string) => formatDateShort(iso, lang),
  };
}

/** Срок словами: «через 25 дней», «сегодня», «5 дней назад» (для просроченного). */
export function useDueText() {
  const { t } = useTranslation();
  const now = useNow(MINUTE);
  return (i: Pick<Installment, 'due_date'>) => {
    const days = daysUntil(i.due_date, now);
    if (days === 0) return t('repayments.due_today');
    return days > 0 ? t('repayments.due_in_days', { count: days }) : t('repayments.overdue_days', { count: -days });
  };
}

/** Метка просроченного взноса: нейтрально-предупреждающий цвет и иконка, без красного (D-102); в деталях — крупнее (Кирилл 2026-12-03). */
export function OverdueBadge({ className, size = 'default' }: { className?: string; size?: 'default' | 'lg' }) {
  const { t } = useTranslation();
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full bg-status-rejected-muted font-medium text-status-rejected',
        size === 'lg' ? 'gap-2 px-3 py-1.5 text-sm' : 'gap-1.5 px-2.5 py-1 text-xs',
        className,
      )}
    >
      <Icon icon={RiErrorWarningLine} className={size === 'lg' ? 'size-5' : 'size-4'} />
      {t('repayments.overdue')}
    </span>
  );
}

/** Строка взноса: дата и срок, поставщик, сумма; нажатие открывает детали. */
export function InstallmentRow({ item, onOpen }: { item: Installment; onOpen: () => void }) {
  const { t } = useTranslation();
  const { money, date } = useMoneyAndDate();
  const due = useDueText();
  const overdue = item.status === 'overdue';
  const paid = item.status === 'paid';
  return (
    <li>
      <button
        type="button"
        onClick={onOpen}
        className="flex min-h-11 w-full items-center gap-3 rounded-lg px-2 py-2.5 text-start outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="text-sm font-medium">
            <bdi>{date(item.due_date)}</bdi>
          </span>
          <span className={cn('truncate text-xs', overdue ? 'text-status-rejected' : 'text-muted-foreground')}>
            {paid && item.paid_at ? t('repayments.paid_on', { date: date(item.paid_at) }) : overdue ? t('repayments.overdue') : due(item)}
            {' · '}
            <bdi>{item.supplier_name}</bdi>
          </span>
        </span>
        <span className="text-sm font-medium tabular-nums">
          <MoneyText value={money(item)} />
        </span>
        <Icon icon={RiArrowRightSLine} className="size-5 text-muted-foreground" />
      </button>
    </li>
  );
}
