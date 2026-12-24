import type { ParseKeys } from 'i18next';
import { useId, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { Card } from '@/shared/ui';

type PurchaseStep = { title: ParseKeys; hint: ParseKeys; action?: ReactNode };

const STEPS: readonly PurchaseStep[] = [
  { title: 'purchases.instruction_quote', hint: 'purchases.instruction_quote_hint' },
  { title: 'purchases.instruction_po', hint: 'purchases.instruction_po_hint' },
  // Третий шаг — что дальше: погашение по графику, платежи появятся на этой же странице (Кирилл 2026-11-30).
  { title: 'purchases.instruction_pay', hint: 'purchases.instruction_pay_hint' },
];

export function HowToBuyBlock({ action }: { action?: ReactNode }) {
  const { t } = useTranslation();
  const titleId = useId();
  return (
    <section aria-labelledby={titleId} className="flex min-w-0 flex-col gap-3">
      <div className="flex min-h-8 flex-wrap items-center justify-between gap-2">
        <h2 id={titleId} className="font-heading text-xl font-semibold">{t('home.how_to_buy.title')}</h2>
        {action}
      </div>
      <Card className="min-w-0 gap-3 border border-border p-5 pb-4 ring-0 sm:p-7 sm:pb-5">
        <PurchaseSteps steps={STEPS} />
      </Card>
    </section>
  );
}

export function PurchaseSteps({ steps, compact = false }: { steps: readonly PurchaseStep[]; compact?: boolean }) {
  const { t } = useTranslation();
  return (
    <ol className={compact ? 'flex flex-col' : 'flex flex-1 flex-col sm:min-h-64'}>
      {steps.map(({ title, hint, action }, i) => (
        <li key={title} className={i < steps.length - 1 ? 'flex flex-auto flex-col' : 'flex flex-col'}>
          <span className="flex items-start gap-3">
            <span
              aria-hidden="true"
              className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-status-received-muted text-base font-semibold tabular-nums text-status-received"
            >
              {i + 1}
            </span>
            <span className="flex min-w-0 flex-1 flex-col gap-1">
              <span className="text-base font-semibold">{t(title)}</span>
              <span className="text-sm text-muted-foreground">{t(hint)}</span>
            </span>
            {action}
          </span>
          {i < steps.length - 1 && (
            <span aria-hidden="true" className="flex min-h-5 flex-1 items-center ps-13">
              <span className="h-px w-full bg-border" />
            </span>
          )}
        </li>
      ))}
    </ol>
  );
}
