// Блок лимита главной (D-099, D-105, A-084): содержимое слайда в стеклянной карточке (GlassBackdrop — у слайдера);
// доступная сумма крупно, полоса доли использованного, под ней «одобрено» и сумма использованного с долей рядом.
// Тексты — белые (on-glass) и белые с прозрачностью; строки «обновлено» нет, офлайн — «данные на {time}» (A-084).
// Одна главная кнопка, белая: «Новая покупка»; лимит выбран полностью — «Написать менеджеру» (SC-07 A2).
// Лимит отменён после активации — суммы остаются, под ними плашка и «Связаться с нами» (A4, D-086).
// Текст держится в верхней тёмной части карточки, кнопка — внизу (контраст на светлом низу фона — только у кнопки).
import { RiWhatsappLine } from '@remixicon/react';
import { Fragment, type ReactNode, useEffect, useId } from 'react';
import { useTranslation } from 'react-i18next';

import { availableOf, limitShare, type Limit } from '@/entities/limit';
import { PurchaseRequest } from '@/features/request-purchase';
import { track } from '@/shared/analytics';
import { supportWhatsappUrl } from '@/shared/config';
import { formatMoney, formatPercent, formatTime, isLanguage } from '@/shared/i18n';
import { useOnline } from '@/shared/lib';
import { Button, Icon, Ltr, Progress } from '@/shared/ui';
import { LimitAmount } from './application-stage-card';

const NBSP = '\u00a0';

export interface LimitOverviewProps {
  limit: Pick<Limit, 'status' | 'approved' | 'used' | 'available'>;
  /** Название компании на языке интерфейса — в готовые тексты WhatsApp. */
  company: string;
  /** Время последнего успешного получения сумм (dataUpdatedAt запроса). */
  updatedAt: number;
  /** Офлайн для историй; в приложении — из useOnline. */
  forceOffline?: boolean;
  /** Подпись над суммой — заявка лимита в слайдере (D-105). */
  caption?: ReactNode;
}

export function LimitOverview({ limit, company, updatedAt, forceOffline = false, caption }: LimitOverviewProps) {
  const { t, i18n } = useTranslation();
  const titleId = useId();
  const lang = isLanguage(i18n.language) ? i18n.language : 'en';
  const online = useOnline() && !forceOffline;
  const share = limitShare(limit);
  const available = availableOf(limit);
  const cancelled = limit.status === 'cancelled';
  const fullyUsed = !cancelled && available.amount_minor === 0;
  const money = (m: Limit['approved']) => formatMoney(m.amount_minor / 100, lang);

  useEffect(() => {
    if (share.inconsistent) track('data_inconsistency', { kind: 'used_exceeds_approved' });
  }, [share.inconsistent]);
  useEffect(() => {
    if (fullyUsed) track('limit_fully_used_viewed', {});
  }, [fullyUsed]);

  const usage = share.percent === 0 ? t('limit.not_used_yet') : fullyUsed ? t('limit.fully_used') : t('limit.used_share', { percent: formatPercent(share.percent, lang) });

  let action: ReactNode = null;
  if (fullyUsed) {
    action = (
      <Button asChild size="lg" variant="inverse" className="min-h-11 w-full sm:w-auto">
        <a href={supportWhatsappUrl(t('support.prefill.limit_full', { company }))} target="_blank" rel="noopener noreferrer">
          <Icon icon={RiWhatsappLine} data-icon="inline-start" />
          {t('home.manager.cta')}
        </a>
      </Button>
    );
  } else if (!cancelled) {
    action = <PurchaseRequest limit={limit} available={available} company={company} triggerVariant="inverse" />;
  }

  return (
    // div, а не section: в слайдере несколько лимитов, область (landmark) — у слайда с подписью «Лимит N из M».
    <div aria-labelledby={titleId} role="group" className="mx-auto flex min-h-88 w-full max-w-md flex-col items-center gap-5 text-center text-on-glass">
      <div className="flex flex-col items-center gap-2">
        {caption ? <p className="text-sm text-on-glass-muted">{caption}</p> : null}
        <h2 id={titleId} tabIndex={-1} className="font-heading text-base font-medium outline-none">
          {t('limit.available')}
        </h2>
        <LimitAmount value={available} />
      </div>
      <div className="flex w-full flex-col gap-3">
        {/* Полоса — от начала строки (Progress зеркалится сам); величина продублирована текстом у суммы использованного. */}
        <Progress tone="inverse" value={share.share * 100} aria-label={t('limit.used')} getValueLabel={() => usage} className="h-2" />
        <dl className="flex items-end justify-between gap-4 text-start">
          <div className="flex flex-col gap-0.5">
            <dt className="text-sm text-on-glass-muted">{t('limit.approved')}</dt>
            <dd>
              <Money value={money(limit.approved)} />
            </dd>
          </div>
          {/* Заголовка «Использовано» нет (A-084): доля стоит рядом с суммой; dt — для чтения экранным диктором. */}
          <div className="flex flex-col items-end gap-0.5 text-end">
            <dt className="sr-only">{t('limit.used')}</dt>
            <dd className="flex flex-wrap items-baseline justify-end gap-x-2">
              <Money value={money(limit.used)} />
              <span className="text-sm text-on-glass-muted">{usage}</span>
            </dd>
          </div>
        </dl>
        {fullyUsed ? <p className="text-sm text-on-glass-muted">{t('limit.fully_used_hint')}</p> : null}
      </div>
      {cancelled ? <CancelledNotice /> : null}
      {action ? <div className="mt-auto flex w-full justify-center">{action}</div> : null}
      {online ? null : <p className="text-xs text-on-glass-muted">{t('common.cached_at', { time: formatTime(updatedAt) })}</p>}
    </div>
  );
}

function Money({ value }: { value: string }) {
  return (
    <span className="tabular-nums">
      {/* Изолируется только число: валюта остаётся в направлении текста (AR «150,000 ر.س», как у крупной суммы). */}
      {value.split(NBSP).map((part, i) => (
        <Fragment key={part}>
          {i > 0 ? NBSP : null}
          {/\d/.test(part) ? <Ltr>{part}</Ltr> : part}
        </Fragment>
      ))}
    </span>
  );
}

/** Лимит отменён после активации (SC-07 A4, бенчмарк № 175): серая плашка без причины и «Связаться с нами». */
function CancelledNotice() {
  const { t } = useTranslation();
  useEffect(() => track('limit_cancelled_viewed', {}), []);
  return (
    <section role="status" className="flex w-full flex-col items-start gap-3 rounded-xl border border-on-glass-muted/40 p-4 text-start text-sm sm:flex-row sm:items-center sm:justify-between">
      <p>{t('limit.cancelled')}</p>
      <Button asChild variant="inverse" className="min-h-11 shrink-0">
        <a href={supportWhatsappUrl()} target="_blank" rel="noopener noreferrer">
          <Icon icon={RiWhatsappLine} data-icon="inline-start" />
          {t('application.cancelled.contact')}
        </a>
      </Button>
    </section>
  );
}
