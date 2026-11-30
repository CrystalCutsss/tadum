// Блок «Покупки» главной (D-105, A-085): без карточки-обёртки — заголовок и серые плитки сделок текущего лимита с
// горизонтальной прокруткой, тот же дизайн, что у карточек платежей: сверху «Оплачено 20 Nov» (год — если не текущий),
// сумма, внизу статус одним словом; нажатие ничего не открывает. До первой покупки — три шага «Как оформить покупку».
import { RiErrorWarningLine, type RemixiconComponentType } from '@remixicon/react';
import { Fragment, useId } from 'react';
import { useTranslation } from 'react-i18next';

import type { Deal } from '@/shared/api';
import { formatDateShort, formatMoney, isLanguage } from '@/shared/i18n';
import { Ltr, RiCheckboxCircleFill, RiProgress4Line, RiTimeLine, StatusLabel, Tile, type StatusLabelProps } from '@/shared/ui';

const NBSP = ' ';
const STEPS = ['how_to_buy.step1', 'how_to_buy.step2', 'how_to_buy.step3'] as const;

/** Сначала покупки в работе (ещё не оплачены поставщику), затем оплаченные — от новых к старым. */
function byRecent(a: Deal, b: Deal): number {
  if (!a.paid_at || !b.paid_at) return a.paid_at ? 1 : b.paid_at ? -1 : 0;
  return b.paid_at.localeCompare(a.paid_at);
}

export function PurchasesBlock({ deals }: { deals: readonly Deal[] }) {
  const { t } = useTranslation();
  const titleId = useId();
  const visible = [...deals].sort(byRecent);
  return (
    <section aria-labelledby={titleId} className="flex min-w-0 flex-col gap-4">
      <h2 id={titleId} className="flex min-h-11 items-center font-heading text-xl font-semibold">
        {t('home.purchases.title')}
      </h2>
      {visible.length === 0 ? (
        <div className="flex flex-col gap-4">
          <p className="text-sm text-muted-foreground">{t('home.purchases.empty_title')}</p>
          <ol className="flex flex-col gap-4">
            {STEPS.map((key, i) => (
              <li key={key} className="flex items-start gap-3">
                <span aria-hidden="true" className="flex size-7 shrink-0 items-center justify-center rounded-full bg-secondary text-sm font-medium tabular-nums">
                  {i + 1}
                </span>
                <p className="pt-0.5 text-sm">{t(key)}</p>
              </li>
            ))}
          </ol>
        </div>
      ) : (
        // Горизонтальная прокрутка карточек; контейнер фокусируемый — прокрутка доступна с клавиатуры.
        <ul
          tabIndex={0}
          aria-labelledby={titleId}
          className="scrollbar-none md:scrollbar-thin -m-3 flex snap-x snap-mandatory scroll-px-3 gap-3 overflow-x-auto p-3 pb-5 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {visible.map((d) => (
            <PurchaseCard key={d.id} deal={d} />
          ))}
        </ul>
      )}
    </section>
  );
}

type PurchaseStatus = 'quotation' | 'approved' | 'repaying' | 'repaid' | 'cancelled';

/** Статус покупки одним словом: оплаченная поставщику — «погашается», пока есть остаток (Кирилл 2026-11-30). */
function statusOf(deal: Deal): PurchaseStatus {
  if (deal.stage === 'payment_done') return deal.outstanding.amount_minor > 0 ? 'repaying' : 'repaid';
  return deal.stage;
}

const STATUS_LOOK = {
  quotation: { label: 'home.purchases.status.quotation', tone: 'pending', icon: RiTimeLine },
  approved: { label: 'home.purchases.status.approved', tone: 'approved', icon: RiCheckboxCircleFill },
  repaying: { label: 'home.purchases.status.repaying', tone: 'received', icon: RiProgress4Line },
  repaid: { label: 'home.purchases.status.repaid', tone: 'approved', icon: RiCheckboxCircleFill },
  cancelled: { label: 'home.purchases.status.cancelled', tone: 'rejected', icon: RiErrorWarningLine },
} as const satisfies Record<PurchaseStatus, { label: string; tone: StatusLabelProps['tone']; icon: RemixiconComponentType }>;

function PurchaseCard({ deal }: { deal: Deal }) {
  const { t, i18n } = useTranslation();
  const lang = isLanguage(i18n.language) ? i18n.language : 'en';
  const status = statusOf(deal);
  const look = STATUS_LOOK[status];
  return (
    <Tile asChild className="h-72 w-44 shrink-0 snap-start p-4">
      <li>
        {/* Дата сверху — только у оплаченных поставщику; иначе строка пустая, чтобы суммы стояли на одной линии. */}
        <span className="min-h-5 text-sm font-medium text-on-tile-muted">
          {deal.paid_at ? <bdi>{t('home.purchases.paid_on_short', { date: formatDateShort(deal.paid_at, lang) })}</bdi> : null}
        </span>
        <span className="mt-2 text-2xl font-semibold tabular-nums text-on-tile">
          <Money value={formatMoney(deal.amount.amount_minor / 100, lang, { cents: true })} />
        </span>
        <span className="mt-auto flex min-h-11 items-center">
          <StatusLabel tone={look.tone} icon={look.icon}>
            {t(look.label)}
          </StatusLabel>
        </span>
      </li>
    </Tile>
  );
}

/** Сумма с валютой: изолируется только число — в AR «15,000 ر.س». */
function Money({ value }: { value: string }) {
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
