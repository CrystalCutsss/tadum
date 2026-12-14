// Полный список и детали платежа: боковая панель на компьютере и модальное представление на телефоне.
import { RiErrorWarningLine } from '@remixicon/react';
import { useCallback, useRef, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useIsMobile } from '@/shared/lib';
import { useTranslation } from 'react-i18next';

import { purchaseDetails } from '@/entities/purchase';
import { groupSchedule, type Installment, type RepaymentSchedule } from '@/entities/repayment';
import { track } from '@/shared/analytics';
import {
  Alert,
  AlertTitle,
  Button,
  DrawerHeadingRow,
  Icon,
  SideDrawer,
  Skeleton,
  ResponsiveDialog,
  ResponsiveDialogBody,
  ResponsiveDialogContent,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
  useDialogTitleFocus,
} from '@/shared/ui';

import { InstallmentRow, MoneyText, PaymentAction, useDueText, useMoneyAndDate } from './parts';

export type PanelView = { view: 'history' } | { view: 'details' | 'purchase'; id: string; from: 'home' | 'history' };

export interface RepaymentPanelProps {
  renderPurchase?: (id: string) => ReactNode;
  schedule: RepaymentSchedule;
  company: string;
  view: PanelView | null;
  onViewChange: (view: PanelView | null) => void;
}

export function RepaymentPanel({ schedule, company, view, onViewChange, renderPurchase }: RepaymentPanelProps) {
  const { t } = useTranslation();
  const mobile = useIsMobile();
  const { titleProps, focusProps } = useDialogTitleFocus();
  const historyList = useRef<HTMLDivElement>(null);
  const scrollPosition = useRef(0);
  const restoreHistory = useCallback((element: HTMLDivElement | null) => {
    historyList.current = element;
    if (element) element.scrollTop = scrollPosition.current;
  }, []);
  if (!view) return null;
  const item = view.view === 'history' ? undefined : schedule.installments.find((i) => i.id === view.id);
  const title = view.view === 'purchase' ? t('purchases.details') : item ? t('repayments.details.title') : t('purchases.all_payments');
  const goBack = view.view === 'purchase'
    ? () => onViewChange({ ...view, view: 'details' })
    : view.view === 'details' && view.from === 'history'
      ? () => onViewChange({ view: 'history' })
      : undefined;
  const backAction = goBack ? { onClick: goBack, label: t('common.back') } : undefined;
  const openDetails = (i: Installment) => {
    scrollPosition.current = historyList.current?.scrollTop ?? 0;
    track('repayment_details_opened', { status: i.status, source: 'history' });
    onViewChange({ view: 'details', id: i.id, from: 'history' });
  };
  let body: ReactNode;
  if (item && view.view === 'purchase' && renderPurchase) {
    body = renderPurchase(item.deal_id);
  } else if (item && view.view === 'details') {
    body = (
      <Details
        {...(renderPurchase && { onPurchase: () => onViewChange({ ...view, view: 'purchase' }) })}
        item={item}
        company={company}
      />
    );
  } else {
    body = (
      <div className="-mx-3 h-full min-h-0 overflow-y-auto px-3" ref={restoreHistory}>
        <History company={company} schedule={schedule} onOpen={openDetails} />
      </div>
    );
  }
  const onOpenChange = (next: boolean) => {
    if (!next) {
      scrollPosition.current = 0;
      onViewChange(null);
    }
  };

  if (!mobile || view.view === 'history' || view.from === 'history')
    return (
      <SideDrawer open onOpenChange={onOpenChange} title={title} {...(backAction && { backAction })} closeLabel={t('common.close')}
        className={mobile ? 'sm:max-w-none before:inset-0 before:rounded-none before:border-0' : ''}
      >
        {body}
      </SideDrawer>
    );
  return (
    <ResponsiveDialog open onOpenChange={onOpenChange}>
      {/* Высота — по содержимому (Кирилл 2026-12-03): на телефоне шторка не растягивается на весь экран, длинное тело
          прокручивается внутри (до 80 % высоты). */}
      <ResponsiveDialogContent {...focusProps} closeLabel={t('common.close')} showCloseButton={false} aria-describedby={undefined}>
        <ResponsiveDialogHeader>
          <DrawerHeadingRow {...(backAction && { backAction })} closeLabel={t('common.close')} onClose={() => onOpenChange(false)}>
            <ResponsiveDialogTitle {...titleProps}>{title}</ResponsiveDialogTitle>
          </DrawerHeadingRow>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody>{body}</ResponsiveDialogBody>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}

function History({ schedule, onOpen, company }: { company: string; schedule: RepaymentSchedule; onOpen: (i: Installment) => void }) {
  const { t } = useTranslation();
  const groups = groupSchedule(schedule.installments);
  const sections = [
    ['overdue', t('home.payments.status.overdue'), groups.overdue],
    ['upcoming', t('repayments.groups.upcoming'), groups.upcoming],
    ['paid', t('repayments.groups.paid'), groups.paid],
  ] as const;
  if (schedule.installments.length === 0) return <p className="text-sm text-muted-foreground">{t('repayments.history_empty')}</p>;
  return (
    <div className="flex flex-col gap-6">
      {sections.map(([key, label, items]) =>
        items.length > 0 ? (
          <section key={key} aria-label={label} className="flex flex-col gap-2">
            {key !== 'overdue' && <h3 className="font-semibold">{label}</h3>}
            <ul className="home-list-geometry -mx-3">
              {items.map((i) => (
                <InstallmentRow
                  key={i.id}
                  item={i}
                  onOpen={() => onOpen(i)}
                  action={
                    (i.status === 'overdue' || groups.upcoming[0]?.id === i.id) && <PaymentAction item={i} company={company} compact />
                  }
                />
              ))}
            </ul>
          </section>
        ) : null,
      )}
    </div>
  );
}

function Details({
  item,
  company,
  onPurchase,
}: {
  onPurchase?: (id: string) => void;
  item: Installment;
  company: string;
}) {
  const { t } = useTranslation();
  const { money, date, shortDate } = useMoneyAndDate();
  const due = useDueText();
  const purchase = useQuery(purchaseDetails(item.deal_id));
  const purchaseDate = purchase.data?.created_at ? shortDate(purchase.data.created_at) : undefined;
  const overdue = item.status === 'overdue';
  const paid = item.status === 'paid';

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <p className="text-3xl font-medium tabular-nums">
          <MoneyText value={money(item)} />
        </p>
        {!overdue && (
          <p className="text-sm text-muted-foreground">
            {paid && item.paid_at ? t('repayments.paid_on', { date: date(item.paid_at) }) : due(item)}
          </p>
        )}
      </div>
      {/* Номера платежа нет (Кирилл 2026-12-03); на компьютере дата и поставщик — в одну строку. */}
      <dl className="flex flex-col gap-3 text-sm sm:flex-row sm:gap-8">
        <Row label={t('repayments.details.due_date')}>
          <bdi>{date(item.due_date)}</bdi>
        </Row>
        <Row label={t('repayments.details.supplier')}>
          <bdi>{item.supplier_name}</bdi>
        </Row>
        <Row label={t('purchases.payment_deal')}>
          {purchase.isPending ? (
            <Skeleton className="h-5 w-24" aria-label={t('common.loading')} />
          ) : onPurchase ? (
            <Button variant="link" className="h-auto p-0 font-normal text-status-received" onClick={() => onPurchase(item.deal_id)}>
              <bdi>{purchaseDate ?? t('purchases.details')}</bdi>
            </Button>
          ) : (
            <bdi>{purchaseDate ?? t('purchases.unknown')}</bdi>
          )}
        </Row>
      </dl>
      {/* «Как оплатить» — только точка входа (D-104): способ оплаты не прорабатывается, кнопка ведёт в WhatsApp Tadum.
          У просроченного — та же кнопка, без подсказки «Написать нам» (Кирилл 2026-12-03); без иконки. */}
      {overdue ? (
        <Alert variant="destructive" className="flex flex-col gap-3 border-destructive">
          <AlertTitle className="flex items-center gap-2.5 font-normal">
            <Icon icon={RiErrorWarningLine} className="size-4 shrink-0" />
            {t('repayments.overdue')}
          </AlertTitle>
          <PaymentAction item={item} company={company} />
        </Alert>
      ) : (
        <PaymentAction item={item} company={company} />
      )}
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-normal">{children}</dd>
    </div>
  );
}
