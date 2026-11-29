// Блок «Покупки» главной (D-105): сделки текущего лимита — нейтральные карточки с горизонтальной прокруткой
// (поставщик, сумма, стадия словами, дата оплаты поставщику, остаток у оплаченных); нажатие ничего не открывает.
// До первой покупки — три шага «Как оформить покупку».
import { Fragment, useId } from 'react';
import { useTranslation } from 'react-i18next';

import type { Deal } from '@/shared/api';
import { formatDateLong, formatMoney, isLanguage } from '@/shared/i18n';
import { Ltr } from '@/shared/ui';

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
    <section aria-labelledby={titleId} className="flex h-full min-w-0 flex-col gap-4 rounded-xl border bg-card p-4 text-card-foreground md:p-5">
      <h2 id={titleId} className="text-base font-semibold">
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
          className="scrollbar-none md:scrollbar-thin -mx-1 flex snap-x snap-mandatory gap-3 overflow-x-auto px-1 pb-2 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {visible.map((d) => (
            <PurchaseCard key={d.id} deal={d} />
          ))}
        </ul>
      )}
    </section>
  );
}

function PurchaseCard({ deal }: { deal: Deal }) {
  const { t, i18n } = useTranslation();
  const lang = isLanguage(i18n.language) ? i18n.language : 'en';
  const money = (m: Deal['amount']) => formatMoney(m.amount_minor / 100, lang, { cents: true });
  return (
    <li className="flex h-60 w-48 shrink-0 snap-start flex-col gap-2 rounded-lg border bg-background p-4">
      <span className="truncate text-sm font-medium">
        <bdi>{deal.supplier_name ?? '—'}</bdi>
      </span>
      <span className="text-xl font-medium tabular-nums">
        <Money value={money(deal.amount)} />
      </span>
      {/* Оплаченная поставщику — стадия с датой одной строкой; остальные — стадия словами. */}
      <span className="text-xs font-medium text-muted-foreground">
        {deal.paid_at ? t('home.purchases.paid_on', { date: formatDateLong(deal.paid_at, lang) }) : t(`home.purchases.stage.${deal.stage}`)}
      </span>
      {deal.stage === 'payment_done' && deal.outstanding.amount_minor > 0 ? (
        <span className="text-xs">{t('home.purchases.outstanding', { amount: money(deal.outstanding) })}</span>
      ) : null}
    </li>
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
