import { useQuery } from '@tanstack/react-query';
import { useEffect, useRef, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { purchaseDetails, purchaseDocumentQuery } from '@/entities/purchase';
import { repaymentScheduleQuery } from '@/entities/repayment';
import { useStatusPolling, type Deal, type PurchaseDocumentKind } from '@/shared/api';
import { formatDateLong, formatDateShort, formatMoney, isLanguage } from '@/shared/i18n';
import {
  Button,
  Icon,
  RiExternalLinkLine,
  RiFileTextLine,
  SideDrawer,
  Skeleton,
  StatusLabel,
  Table,
  TableBody,
  TableCell,
  TableRow,
} from '@/shared/ui';
import { BlockState } from '../block-state';

export function PurchasePanel({ id, onClose }: { id: string; onClose: () => void }) {
  const { t } = useTranslation();
  return (
    <SideDrawer
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={t('purchases.details')}
      closeLabel={t('common.close')}
    >
      <PurchaseDetailsContent id={id} />
    </SideDrawer>
  );
}

export function PurchaseDetailsContent({ id }: { id: string }) {
  const deal = useQuery(purchaseDetails(id));
  if (deal.isError) return <BlockState block="purchases" retry={() => void deal.refetch()} />;
  if (!deal.data) return <BlockState block="purchases" />;
  return <DealView deal={deal.data} />;
}

function DealView({ deal }: { deal: Deal }) {
  const { t, i18n } = useTranslation();
  const lang = isLanguage(i18n.language) ? i18n.language : 'en';
  const stage = deal.purchase_stage ?? 'quotation';
  const money = (minor: number) => formatMoney(minor / 100, lang, { cents: true });
  const fields: [string, ReactNode][] = [
    [t('purchases.date'), deal.created_at && formatDateShort(deal.created_at, lang)],
    [t('purchases.supplier'), deal.supplier_name?.trim()],
    [t('purchases.amount'), deal.amount.amount_minor > 0 && money(deal.amount.amount_minor)],
  ];
  fields.push([
    t('purchases.status'),
    stage === 'completed' ? (
      <StatusLabel tone="completed" className="font-normal">
        {t('purchases.stage.completed')}
      </StatusLabel>
    ) : (
      <span className="font-normal">{t(`purchases.stage.${stage}`)}</span>
    ),
  ]);
  if (deal.outstanding.amount_minor) fields.push([t('purchases.used'), money(deal.outstanding.amount_minor)]);
  return (
    <div className="flex flex-col gap-10 pb-6 md:pb-0">
      <dl className="grid gap-3 divide-y divide-border text-sm">
        {fields.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4 pb-2 last:pb-0">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="text-end font-normal">
              <bdi>{value || t('purchases.unknown')}</bdi>
            </dd>
          </div>
        ))}
      </dl>
      {Boolean(deal.documents?.length) && (
        <section>
          <h3 className="mb-2 font-semibold">{t('purchases.documents')}</h3>
          <div className="-mx-3">
            <Table aria-label={t('purchases.documents')} className="border-separate border-spacing-0">
              <TableBody>
                {deal.documents?.map(({ kind }) => (
                  <DocumentRow key={kind} id={deal.id} kind={kind} />
                ))}
              </TableBody>
            </Table>
          </div>
        </section>
      )}
      {stage === 'completed' && <FinalSchedule id={deal.id} />}
    </div>
  );
}

function FinalSchedule({ id }: { id: string }) {
  const { t, i18n } = useTranslation();
  const lang = isLanguage(i18n.language) ? i18n.language : 'en';
  const query = useStatusPolling(repaymentScheduleQuery);
  if (!query.data || query.isError) return <BlockState block="payments" {...(query.isError && { retry: () => void query.refetch() })} />;
  const items = query.data.installments.filter((item) => item.deal_id === id).sort((a, b) => a.due_date.localeCompare(b.due_date));
  if (!items.length) return null;
  return (
    <section>
      <h3 className="mb-2 font-semibold">{t('purchases.schedule')}</h3>
      <ul className="grid grid-cols-3 gap-x-4 divide-y divide-border text-sm">
        {items.map((item) => (
          <li key={item.id} className="col-span-full grid grid-cols-subgrid items-baseline py-3">
            <span>
              <bdi>{formatDateLong(item.due_date, lang)}</bdi>
            </span>
            <span className="text-center tabular-nums">
              <bdi>{formatMoney(item.amount.amount_minor / 100, lang, { cents: true })}</bdi>
            </span>
            <span className={item.status === 'overdue' ? 'text-end text-destructive' : 'text-end text-muted-foreground'}>
              {t(item.status === 'paid' ? 'repayments.groups.paid' : `home.payments.status.${item.status}`)}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function DocumentRow({ id, kind }: { id: string; kind: PurchaseDocumentKind }) {
  const { t } = useTranslation();
  const query = useQuery(purchaseDocumentQuery(id, kind));
  const link = useRef<HTMLAnchorElement>(null);
  const supported = !query.isError && query.data && ['application/pdf', 'image/jpeg', 'image/png'].includes(query.data.type);
  useEffect(() => {
    if (!supported || !query.data || !link.current) return;
    const url = URL.createObjectURL(query.data);
    link.current.href = url;
    return () => URL.revokeObjectURL(url);
  }, [query.data, supported]);
  return (
    <TableRow className="group/doc border-0 hover:bg-transparent">
      <TableCell className="relative p-0 after:pointer-events-none after:absolute after:inset-x-3 after:bottom-0 after:h-px after:bg-border group-last/doc:after:hidden">
        {query.isError || (query.data && !supported) ? (
          <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
            <span>{t(`purchases.${kind}`)}</span>
            <span role="alert">{t('purchases.file_error')}</span>
            <Button variant="ghost" size="sm" onClick={() => void query.refetch()}>
              {t('common.retry')}
            </Button>
          </div>
        ) : supported ? (
          <a
            ref={link}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-11 items-center gap-3 rounded-xl px-3 py-2 font-medium hover:bg-muted/50 focus-visible:bg-muted/50"
          >
            <Icon icon={RiFileTextLine} className="text-muted-foreground" />
            {t(`purchases.${kind}`)}
            <Icon icon={RiExternalLinkLine} className="ms-auto text-muted-foreground" />
          </a>
        ) : (
          <Skeleton className="mx-3 my-2 h-7 w-48" />
        )}
      </TableCell>
    </TableRow>
  );
}
