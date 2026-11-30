// Блок «Как оформить покупку» на главной (Кирилл 2026-11-30, A-086): вместо блока «Покупки» — инструкция из трёх шагов
// в одном белом блоке: номер шага, основной и дополнительный текст. Шаги распределены по высоте блока, равной высоте
// карточек платежей; кнопки нет (Кирилл 2026-11-30).
import type { ParseKeys } from 'i18next';
import { useId } from 'react';
import { useTranslation } from 'react-i18next';

// В квадрате шага — номер вместо иконки (Кирилл 2026-11-30).
const STEPS: readonly { title: ParseKeys; hint: ParseKeys }[] = [
  { title: 'home.how_to_buy.quote.title', hint: 'home.how_to_buy.quote.hint' },
  { title: 'home.how_to_buy.send.title', hint: 'home.how_to_buy.send.hint' },
  // Третий шаг — что дальше: погашение по графику, платежи появятся на этой же странице (Кирилл 2026-11-30).
  { title: 'home.how_to_buy.pay.title', hint: 'home.how_to_buy.pay.hint' },
];

export function HowToBuyBlock() {
  const { t } = useTranslation();
  const titleId = useId();
  return (
    <section aria-labelledby={titleId} className="flex min-w-0 flex-col gap-4 rounded-4xl bg-secondary p-7">
      <h2 id={titleId} className="font-heading text-xl font-semibold">
        {t('home.how_to_buy.title')}
      </h2>
      <div className="flex min-h-64 flex-1 flex-col rounded-xl bg-card p-4 text-card-foreground">
        <ol className="flex flex-1 flex-col justify-between gap-5">
          {STEPS.map((s, i) => (
            <li key={s.title} className="flex items-start gap-3">
              <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-status-received-muted text-base font-semibold tabular-nums text-status-received">
                {i + 1}
              </span>
              <span className="flex min-w-0 flex-col gap-1">
                <span className="text-base font-semibold">{t(s.title)}</span>
                <span className="text-sm text-muted-foreground">{t(s.hint)}</span>
              </span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
