// Общие части графика платежей (D-102): сумма, дата и срок взноса, метка «Срок платежа прошёл», строка списка.
import { RiArrowRightSLine, RiCalendarScheduleLine, RiErrorWarningLine } from '@remixicon/react';
import { cn } from 'cn';
import { Fragment } from 'react';
import { useTranslation } from 'react-i18next';

import { daysUntil, isDueSoon, paymentAmount, type Installment } from '@/entities/repayment';
import { formatDateLong, formatDateShort, formatMoney, isLanguage } from '@/shared/i18n';
import { useNow } from '@/shared/lib';
import { track } from '@/shared/analytics';
import { supportWhatsappUrl } from '@/shared/config';
import { Button, Icon, Item, ItemActions, ItemMedia, Ltr } from '@/shared/ui';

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

export function useMoneyAndDate() {
  const { i18n } = useTranslation();
  const lang = isLanguage(i18n.language) ? i18n.language : 'en';
  return {
    money: (amount: Installment['amount']) => formatMoney(amount.amount_minor / 100, lang, { cents: true }),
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

/** Один таймер для всего списка, только пока видны предстоящие платежи. */
export function useDueSoon(items: readonly Installment[]) {
  const now = useNow(items.some((item) => item.status === 'upcoming') ? MINUTE : null);
  return (item: Installment) => isDueSoon(item, now);
}

/** Общая строка главной и полного списка платежей. */
export function InstallmentRow({ item, dueSoon, onOpen, action }: {
  item: Installment;
  dueSoon: boolean;
  onOpen: () => void;
  action?: React.ReactNode;
}) {
  const { t } = useTranslation();
  const { money, shortDate } = useMoneyAndDate();
  return (
    <Item asChild className="relative isolate flex-nowrap gap-2 rounded-none border-0 px-3 py-2 before:pointer-events-none before:absolute before:inset-0 before:-z-10 before:rounded-(--home-list-hover-radius) hover:before:bg-muted/50 has-focus-visible:before:bg-muted/50">
      <li>
        <ItemMedia
          variant="icon"
          className={cn(
            'flex size-10 self-center rounded-lg group-hover/item:bg-card',
            item.status === 'overdue'
              ? 'bg-destructive/10 text-destructive'
              : dueSoon
                ? 'bg-status-rejected-muted text-status-rejected'
                : 'bg-status-received-muted text-status-received',
          )}
        >
          <Icon icon={item.status === 'overdue' ? RiErrorWarningLine : RiCalendarScheduleLine} />
        </ItemMedia>
        <Button
          variant="ghost"
          aria-haspopup="dialog"
          onClick={onOpen}
          className="h-auto min-h-11 min-w-0 flex-1 justify-between gap-1 whitespace-normal px-0 py-1 text-start after:absolute after:inset-0 hover:bg-transparent dark:hover:bg-transparent"
        >
          <span className="flex min-w-0 flex-col gap-0.5">
            <span className="text-base font-semibold text-foreground">
              <MoneyText value={money(paymentAmount(item))} />
            </span>
            <bdi className={cn('text-sm font-normal', item.status === 'overdue' ? 'text-destructive' : 'text-foreground')}>
              {shortDate(item.due_date)}
            </bdi>
            {item.status === 'overdue' && <span className="sr-only">{t('home.payments.status.overdue')}</span>}
          </span>
          {!action && <Icon icon={RiArrowRightSLine} className="size-5 text-muted-foreground" />}
        </Button>
        {action && <ItemActions className="relative shrink-0">{action}</ItemActions>}
      </li>
    </Item>
  );
}

export function PaymentAction({ item, company, compact = false }: { item: Installment; company: string; compact?: boolean }) {
  const { t } = useTranslation();
  const { date } = useMoneyAndDate();
  if (item.status === 'paid') return null;
  const status = item.status;
  return (
    <Button
      asChild
      size={compact ? 'sm' : 'default'}
      variant="default"
      className={compact ? 'shrink-0' : 'min-h-11 w-full sm:w-auto sm:self-start'}
    >
      <a
        href={supportWhatsappUrl(t('support.prefill.repayment_pay', { date: date(item.due_date), company }))}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => track('repayment_pay_clicked', { status })}
      >
        {t('repayments.how_to_pay.cta')}
      </a>
    </Button>
  );
}
