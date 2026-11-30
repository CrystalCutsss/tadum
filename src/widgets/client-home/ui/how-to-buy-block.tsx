// Блок «Как оформить покупку» на главной (Кирилл 2026-11-30, A-086): вместо блока «Покупки» — инструкция из двух шагов
// белыми карточками без обводки, с иконкой, основным и дополнительным текстом, как у блоков документов: получить
// квотацию у поставщика и отправить её нам в WhatsApp; кнопка «Написать нам» открывает WhatsApp с готовым текстом.
import { RiCalendarCheckLine, RiFileList3Line, RiWhatsappLine, type RemixiconComponentType } from '@remixicon/react';
import type { ParseKeys } from 'i18next';
import { useId } from 'react';
import { useTranslation } from 'react-i18next';

import { track, type UsedShareBucket } from '@/shared/analytics';
import { supportWhatsappUrl } from '@/shared/config';
import { Button, Icon } from '@/shared/ui';

const STEPS: readonly { icon: RemixiconComponentType; title: ParseKeys; hint: ParseKeys }[] = [
  { icon: RiFileList3Line, title: 'home.how_to_buy.quote.title', hint: 'home.how_to_buy.quote.hint' },
  { icon: RiWhatsappLine, title: 'home.how_to_buy.send.title', hint: 'home.how_to_buy.send.hint' },
  // Третий шаг — что дальше: погашение по графику, платежи появятся на этой же странице (Кирилл 2026-11-30).
  { icon: RiCalendarCheckLine, title: 'home.how_to_buy.pay.title', hint: 'home.how_to_buy.pay.hint' },
];

export interface HowToBuyBlockProps {
  /** Название компании на языке интерфейса — в готовый текст WhatsApp. */
  company: string;
  /** Доля использованного лимита корзиной — в событие. */
  usedShareBucket: UsedShareBucket;
}

export function HowToBuyBlock({ company, usedShareBucket }: HowToBuyBlockProps) {
  const { t } = useTranslation();
  const titleId = useId();
  return (
    <section aria-labelledby={titleId} className="flex min-w-0 flex-col gap-4 rounded-4xl bg-secondary p-5">
      <h2 id={titleId} className="font-heading text-xl font-semibold">
        {t('home.how_to_buy.title')}
      </h2>
      {/* Шаги — одним белым блоком с разделителями; высота блока на компьютере равна высоте карточек платежей, кнопка внизу —
          на одной линии с кнопкой выделенной карточки (Кирилл 2026-11-30). */}
      <div className="flex min-h-75 flex-1 flex-col rounded-xl bg-card p-4 text-card-foreground">
        <ol className="flex flex-col divide-y">
          {STEPS.map((s) => (
            <li key={s.title} className="flex items-start gap-3 py-4 first:pt-0">
              <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-status-received-muted text-status-received">
                <Icon icon={s.icon} />
              </span>
              <span className="flex min-w-0 flex-col gap-1">
                <span className="text-base font-semibold">{t(s.title)}</span>
                <span className="text-sm text-muted-foreground">{t(s.hint)}</span>
              </span>
            </li>
          ))}
        </ol>
        <Button asChild className="mt-auto min-h-11 self-start max-sm:mt-3 max-sm:w-full">
          <a
            href={supportWhatsappUrl(t('support.prefill.quotation', { company }))}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => track('how_to_buy_whatsapp_clicked', { used_share_bucket: usedShareBucket })}
          >
            {t('home.manager.cta')}
          </a>
        </Button>
      </div>
    </section>
  );
}
