import { RiArrowRightSLine, RiCheckLine } from '@remixicon/react';
import { useInfiniteQuery } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { isPastPurchase, purchasePages } from '@/entities/purchase';
import type { Deal } from '@/shared/api';
import { formatDateLong, formatMoney, isLanguage } from '@/shared/i18n';
import { purchaseReference, useMediaQuery } from '@/shared/lib';
import { Button, Card, Icon, ItemMedia, RiFileTextLine, RiUploadCloud2Line, SideDrawer, StatusLabel, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/ui';
import { BlockState } from '../block-state';
import { HowToBuyBlock } from '../how-to-buy-block';
import { OrderUpload } from './order-upload';
import { PurchaseDetailsContent, PurchasePanel } from './purchase-panel';

const desktopColumns = ['purchases.amount', 'purchases.number', 'purchases.date', 'purchases.status'] as const;
const mobileColumns = ['purchases.date', 'purchases.number', 'purchases.amount', 'purchases.status'] as const;
type PurchaseColumns = typeof desktopColumns | typeof mobileColumns;
const columnDivider =
  'md:relative md:after:pointer-events-none md:after:absolute md:after:inset-x-0 md:after:bottom-0 md:after:h-px md:after:bg-border md:first:after:start-3 md:last:after:end-3';

type PurchaseView = { view: 'details'; id: string } | { view: 'archive'; id?: string };

function initialPurchaseView(initialCase: string | undefined, items: Deal[]): PurchaseView | null {
  if (initialCase === 'archive' || initialCase === 'inactive') {
    const archived = items.find(isPastPurchase);
    if (!archived) return null;
    return initialCase === 'archive' ? { view: 'archive' } : { view: 'archive', id: archived.id };
  }
  if (initialCase !== 'upload' && initialCase !== 'purchase') return null;
  const deal = initialCase === 'upload'
    ? items.find((item) => item.purchase_stage === 'waiting_po')
    : items.findLast((item) => item.purchase_stage === 'completed');
  return deal ? { view: 'details', id: deal.id } : null;
}

export function Purchases({ initialCase, readOnly = false }: { initialCase?: string | undefined; readOnly?: boolean }) {
  const { t } = useTranslation();
  const query = useInfiniteQuery(purchasePages);
  const [chosenView, setView] = useState<PurchaseView | null>();
  const items = query.data?.pages.flatMap((page) => page.items) ?? [];
  // До первого действия пользователя начальная панель разрешается по данным первой страницы.
  const view = chosenView === undefined ? initialPurchaseView(initialCase, items) : chosenView;
  const archive = view?.view === 'archive';
  const archivedId = archive ? view.id : undefined;
  const marker = useRef<HTMLButtonElement>(null);
  const { fetchNextPage, hasNextPage, isFetching, isFetchNextPageError } = query;
  useEffect(() => {
    if (!marker.current || !hasNextPage || isFetching || isFetchNextPageError || archivedId) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting) void fetchNextPage();
    });
    observer.observe(marker.current);
    return () => observer.disconnect();
  }, [hasNextPage, isFetching, fetchNextPage, isFetchNextPageError, archive, archivedId]);
  if (query.isError && !isFetchNextPageError) return <BlockState block="purchases" retry={() => void query.refetch()} />;
  if (!query.data) return <BlockState block="purchases" />;
  if (!items.length) return <HowToBuyBlock />;
  const active = items.filter((deal) => !isPastPurchase(deal));
  const inactive = items.filter(isPastPurchase);
  const allRepaid = !hasNextPage && !active.length && inactive.some((deal) => deal.purchase_stage === 'completed');
  const archiveButton = inactive.length > 0 && (
    <Button variant="secondary" size="sm" onClick={() => setView({ view: 'archive' })}>
      {t('purchases.inactive')}
    </Button>
  );
  const more = hasNextPage && (
    <div className="mt-3 text-center">
      {isFetchNextPageError && <p role="alert">{t('purchases.load_error')}</p>}
      <Button ref={marker} variant="secondary" disabled={isFetching} onClick={() => void fetchNextPage()}>
        {t(isFetchNextPageError ? 'common.retry' : isFetching ? 'common.loading' : 'purchases.more')}
      </Button>
    </div>
  );
  return (
    <>
      {allRepaid ? (
        <HowToBuyBlock action={archiveButton} />
      ) : (
        <section aria-label={t('purchases.title')} className="flex min-w-0 flex-col gap-3">
          <div className="flex min-h-8 flex-wrap items-center justify-between gap-2">
            <h2 className="font-heading text-xl font-semibold">{t('purchases.title')}</h2>
            {archiveButton}
          </div>
          <Card
            className={active.length
              ? 'min-w-0 gap-3 overflow-visible rounded-none bg-transparent p-0 ring-0 md:overflow-hidden home-list-geometry md:rounded-2xl md:border md:border-border md:bg-card md:p-(--home-list-inset)'
              : 'min-w-0 home-list-geometry border border-border p-(--home-list-inset) ring-0 max-md:@xs:p-3 max-md:@md:p-5'}
          >
            {active.length ? (
              <PurchaseList deals={active} readOnly={readOnly} onOpen={(id) => setView({ view: 'details', id })} label={t('purchases.title')} />
            ) : (
              <p className="text-sm text-muted-foreground">{t('purchases.no_active')}</p>
            )}
            {!archive && more}
          </Card>
        </section>
      )}
      {view?.view === 'details' && <PurchasePanel key={view.id} id={view.id} onClose={() => setView(null)} />}
      {archive && (
        <SideDrawer
          open
          title={t(archivedId ? 'purchases.details' : 'purchases.inactive')}
          closeLabel={t('common.close')}
          {...(archivedId && { backAction: { label: t('common.back'), onClick: () => setView({ view: 'archive' }) } })}
          onOpenChange={(open) => {
            if (!open) setView(null);
          }}
        >
          {archivedId ? (
            <PurchaseDetailsContent id={archivedId} />
          ) : (
            <>
              <div className="home-list-geometry md:-mx-3">
                <PurchaseList deals={inactive} label={t('purchases.inactive')} onOpen={(id) => setView({ view: 'archive', id })} />
              </div>
              {more}
            </>
          )}
        </SideDrawer>
      )}
    </>
  );
}

function PurchaseList({ deals, label, onOpen, readOnly = false }: { deals: Deal[]; label: string; onOpen: (id: string) => void; readOnly?: boolean }) {
  const { t } = useTranslation();
  const columns = useMediaQuery('(min-width: 48rem)') ? desktopColumns : mobileColumns;
  const [order, setOrder] = useState<{ id: string; trigger: HTMLButtonElement; details: HTMLButtonElement | null } | null>(null);
  return (
    <div className="@container">
      <Table aria-label={label} className="block table-fixed border-separate border-spacing-0 md:table">
        <TableHeader className="sr-only md:not-sr-only md:table-header-group md:after:table-row md:after:h-3.5">
          <TableRow className="hover:bg-transparent">
            {columns.map((key) => (
              <TableHead key={key} scope="col" className={`${columnDivider} px-2 whitespace-normal text-muted-foreground first:ps-3 last:pe-3 md:@max-lg:px-1 md:first:w-41 md:@xl:first:w-3/10`}>
                {t(key)}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody className="grid gap-3 md:table-row-group">
          {deals.map((deal) => (
            <PurchaseRow
              key={deal.id}
              deal={deal}
              columns={columns}
              readOnly={readOnly}
              onOpen={() => onOpen(deal.id)}
              onUpload={(trigger, details) => setOrder({ id: deal.id, trigger, details })}
            />
          ))}
        </TableBody>
      </Table>
      {order && !readOnly && (
        <OrderUpload
          id={order.id}
          onClose={() => {
            setOrder(null);
            // После успешной загрузки кнопку заменяет статус, фокус переходит на саму сделку.
            requestAnimationFrame(() => (order.trigger.isConnected ? order.trigger : order.details)?.focus());
          }}
        />
      )}
    </div>
  );
}

interface PurchaseRowProps {
  deal: Deal;
  columns: PurchaseColumns;
  onOpen: () => void;
  onUpload: (trigger: HTMLButtonElement, details: HTMLButtonElement | null) => void;
  readOnly: boolean;
}

function PurchaseRow({ deal, columns, onOpen, onUpload, readOnly }: PurchaseRowProps) {
  const { t, i18n } = useTranslation();
  const details = useRef<HTMLButtonElement>(null);
  const lang = isLanguage(i18n.language) ? i18n.language : 'en';
  const date = deal.created_at ? formatDateLong(deal.created_at, lang) : t('purchases.unknown');
  const reference = purchaseReference(deal.id);
  const stage = deal.purchase_stage ?? 'quotation';
  const requiresOrder = !readOnly && stage === 'waiting_po';
  const action = requiresOrder && (
    <Button
      type="button"
      size="sm"
      aria-haspopup="dialog"
      className="h-auto max-w-full whitespace-normal py-1.5"
      onClick={(event) => {
        event.stopPropagation();
        onUpload(event.currentTarget, details.current);
      }}
    >
      {t('purchases.upload_po')}
    </Button>
  );
  const amount = deal.amount.amount_minor ? formatMoney(deal.amount.amount_minor / 100, lang, { cents: true }) : t('purchases.unknown');
  const media = stage === 'completed'
    ? { icon: RiCheckLine, color: 'bg-status-approved-muted text-status-approved' }
    : requiresOrder
      ? { icon: RiUploadCloud2Line, color: 'bg-status-received-muted text-status-received' }
      : { icon: RiFileTextLine, color: 'bg-muted text-muted-foreground' };
  const primary = (
    <div className="flex min-w-0 items-center gap-2">
      <ItemMedia aria-hidden="true" variant="icon" className={`hidden size-10 rounded-lg md:flex md:group-hover/row:bg-card md:group-focus-within/row:bg-card ${media.color}`}>
        <Icon icon={media.icon} />
      </ItemMedia>
      <h3 className="min-w-0">
        <button
          ref={details}
          className="flex max-w-full flex-col justify-center text-start md:min-h-11"
          onClick={(event) => {
            event.stopPropagation();
            onOpen();
          }}
        >
          <span className="flex items-center gap-1">
            <bdi className="text-base font-semibold">{columns[0] === 'purchases.amount' ? amount : date}</bdi>
            <Icon icon={RiArrowRightSLine} className="size-5 shrink-0 text-muted-foreground md:hidden" />
          </span>
          <bdi dir="ltr" className="sr-only">{reference}</bdi>
        </button>
      </h3>
    </div>
  );
  const values = {
    'purchases.date': <bdi>{date}</bdi>,
    'purchases.number': <bdi dir="ltr" className="min-w-0 wrap-anywhere">{reference}</bdi>,
    'purchases.amount': <bdi>{amount}</bdi>,
    'purchases.status': action || (stage === 'completed' ? (
      <StatusLabel tone="completed" className="font-normal">
        {t('purchases.stage.completed')}
      </StatusLabel>
    ) : (
      <span>{t(`purchases.stage.${stage}`)}</span>
    )),
  };
  return (
    <TableRow
      onClick={onOpen}
      className="group/row grid cursor-pointer grid-cols-1 gap-3 rounded-2xl border-border bg-transparent p-5 hover:bg-transparent max-md:border! md:table-row md:rounded-none md:border-0 md:p-0"
    >
      {columns.map((key) => (
        <TableCell
          key={key}
          className="flex min-w-0 items-baseline justify-between gap-4 p-0 text-end whitespace-normal first:text-start md:table-cell md:px-2 md:@max-lg:px-1 md:py-3 md:text-start md:group-hover/row:bg-muted/50 md:group-focus-within/row:bg-muted/50 md:first:rounded-s-(--home-list-hover-radius) md:first:ps-3 md:last:rounded-e-(--home-list-hover-radius) md:last:pe-3"
        >
          {key !== columns[0] && (
            <span className="shrink-0 text-start text-sm text-on-tile-muted md:hidden">{t(key)}</span>
          )}
          {key === columns[0] ? primary : values[key]}
        </TableCell>
      ))}
    </TableRow>
  );
}
