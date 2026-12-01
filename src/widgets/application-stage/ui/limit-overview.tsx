// Блок лимита главной (D-099, D-105, A-084): содержимое слайда в стеклянной карточке (GlassBackdrop — у слайдера);
// доступная сумма крупно, полоса доли использованного, под ней «Одобрено» и «Использовано N%» подписями над суммами.
// Тексты — белые (on-glass) и белые с прозрачностью; строки «обновлено» нет, офлайн — «данные на {time}» (A-084).
// Под суммами, внутри карточки — белая кнопка (Кирилл 2026-11-30): «Новая покупка»; лимит выбран полностью —
// «Написать менеджеру» (SC-07 A2); лимит отменён после активации — плашка и «Связаться с нами» (A4, D-086).
import { RiWhatsappLine } from '@remixicon/react';
import { Fragment, type ReactNode, useEffect, useId, useRef } from 'react';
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
  /** Ширина ряда с полосой прогресса (px) при каждом изменении — по ней экран задаёт диаметр сферы фона (GlassBackdrop sphereSpan). */
  onTrackWidth?: (width: number) => void;
}

export function LimitOverview({ limit, company, updatedAt, forceOffline = false, caption, onTrackWidth }: LimitOverviewProps) {
  const { t, i18n } = useTranslation();
  const titleId = useId();
  const lang = isLanguage(i18n.language) ? i18n.language : 'en';
  const online = useOnline() && !forceOffline;
  const share = limitShare(limit);
  const available = availableOf(limit);
  const cancelled = limit.status === 'cancelled';
  const fullyUsed = !cancelled && available.amount_minor === 0;
  const money = (m: Limit['approved']) => formatMoney(m.amount_minor / 100, lang);
  const trackRef = useTrackWidth(onTrackWidth);

  useEffect(() => {
    if (share.inconsistent) track('data_inconsistency', { kind: 'used_exceeds_approved' });
  }, [share.inconsistent]);
  useEffect(() => {
    if (fullyUsed) track('limit_fully_used_viewed', {});
  }, [fullyUsed]);

  const usage = share.percent === 0 ? t('limit.not_used_yet') : fullyUsed ? t('limit.fully_used') : t('limit.used_share', { percent: formatPercent(share.percent, lang) });

  return (
    // div, а не section: в слайдере несколько лимитов, область (landmark) — у слайда с подписью «Лимит N из M».
    <div aria-labelledby={titleId} role="group" className="mx-auto flex w-full max-w-md flex-col items-center gap-8 pt-4 pb-2 text-center text-on-glass">
      <div className="flex flex-col items-center gap-2">
        {caption ? <p className="text-sm text-on-glass-muted">{caption}</p> : null}
        <h2 id={titleId} tabIndex={-1} className="font-heading text-base font-medium outline-none">
          {t('limit.available')}
        </h2>
        <LimitAmount value={available} centered />
      </div>
      <div ref={trackRef} className="flex w-full flex-col gap-3">
        {/* Полоса — от начала строки (Progress зеркалится сам); величина продублирована текстом у суммы использованного. */}
        <Progress tone="inverse" value={share.share * 100} aria-label={t('limit.used')} getValueLabel={() => usage} className="h-2" />
        <dl className="flex items-end justify-between gap-4 text-start">
          <div className="flex flex-col gap-0.5">
            <dt className="text-sm text-on-glass-muted">{t('limit.approved')}</dt>
            <dd>
              <Money value={money(limit.approved)} />
            </dd>
          </div>
          {/* «Использовано N%» — подписью над суммой, как «Одобрено»; колонка выключена по концу строки (Кирилл 2026-11-30). */}
          <div className="flex flex-col items-end gap-0.5 text-end">
            <dt className="text-sm text-on-glass-muted">{t('limit.used_label', { percent: formatPercent(share.percent, lang) })}</dt>
            <dd>
              <Money value={money(limit.used)} />
            </dd>
          </div>
        </dl>
        {fullyUsed ? <p className="text-sm text-on-glass-muted">{t('limit.fully_used_hint')}</p> : null}
      </div>
      <LimitActions limit={limit} company={company} />
      {online ? null : <p className="text-xs text-on-glass-muted">{t('common.cached_at', { time: formatTime(updatedAt) })}</p>}
    </div>
  );
}

/** Сообщает ширину ряда с полосой прогресса (ResizeObserver); без колбэка не наблюдает. */
function useTrackWidth(onWidth: ((width: number) => void) | undefined) {
  const ref = useRef<HTMLDivElement>(null);
  const callback = useRef(onWidth);
  useEffect(() => {
    callback.current = onWidth;
  });
  const observe = Boolean(onWidth);
  useEffect(() => {
    const node = ref.current;
    if (!node || !observe) return;
    const report = () => callback.current?.(Math.round(node.getBoundingClientRect().width));
    report();
    const observer = new ResizeObserver(report);
    observer.observe(node);
    return () => observer.disconnect();
  }, [observe]);
  return ref;
}

/** Действие под суммами карточки лимита. */
function LimitActions({ limit, company }: Pick<LimitOverviewProps, 'limit' | 'company'>) {
  const { t } = useTranslation();
  const available = availableOf(limit);
  const cancelled = limit.status === 'cancelled';
  const fullyUsed = !cancelled && available.amount_minor === 0;
  if (cancelled) return <CancelledNotice />;
  let action: ReactNode;
  if (fullyUsed) {
    action = (
      <Button asChild size="lg" variant="inverse" className="min-h-11 w-full sm:w-auto">
        <a href={supportWhatsappUrl(t('support.prefill.limit_full', { company }))} target="_blank" rel="noopener noreferrer">
          <Icon icon={RiWhatsappLine} data-icon="inline-start" />
          {t('home.manager.cta')}
        </a>
      </Button>
    );
  } else {
    action = <PurchaseRequest limit={limit} available={available} company={company} triggerVariant="inverse" />;
  }

  // На телефоне отступ от сумм до кнопки вдвое больше (Кирилл 2026-11-30): gap-8 группы + mt-8.
  return <div className="mt-8 flex w-full justify-center sm:mt-0">{action}</div>;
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
