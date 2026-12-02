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
      {/* На телефоне шаги лежат прямо на фоне блока — без белой подложки и её отступов, поэтому шире на 32 px
          (Кирилл 2026-12-01); с sm — белый блок высотой с карточки платежей. */}
      <div className="flex flex-1 flex-col sm:min-h-64 sm:rounded-xl sm:bg-card sm:p-4 sm:text-card-foreground">
        {/* Разделители между шагами (Кирилл 2026-12-01): не добавляют высоты — стоят посередине прежнего зазора
            (минимум 20 px, как был gap-5), ширина — по тексту, начало — от края текста (ps-13 = квадрат 40 px + gap-3). */}
        <ol className="flex flex-1 flex-col">
          {STEPS.map((s, i) => (
            <li key={s.title} className={i < STEPS.length - 1 ? 'flex flex-auto flex-col' : 'flex flex-col'}>
              {/* Квадрат номера: на телефоне, где шаги лежат на сером фоне блока, — белый (в тёмной теме — светло-серый,
                  белый 15 % поверх фона); с sm, на белом блоке, — голубой, как был (Кирилл 2026-12-02). */}
              <span className="flex items-start gap-3">
                <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-card text-base font-semibold tabular-nums text-status-received dark:bg-foreground/15 sm:bg-status-received-muted dark:sm:bg-status-received-muted">
                  {i + 1}
                </span>
                <span className="flex min-w-0 flex-col gap-1">
                  <span className="text-base font-semibold">{t(s.title)}</span>
                  <span className="text-sm text-on-tile-muted sm:text-muted-foreground">{t(s.hint)}</span>
                </span>
              </span>
              {i < STEPS.length - 1 && (
                <span aria-hidden="true" className="flex min-h-5 flex-1 items-center ps-13">
                  <span className="h-px w-full bg-border" />
                </span>
              )}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
