// Слайдер лимитов главной (D-105): лимитов может быть несколько — по одному на заявку. Горизонтальная прокрутка на
// нативном CSS scroll-snap (без библиотек — бюджет JS, D-103): свайп на телефоне, стрелки на компьютере, точки внизу.
// Активный слайд — тот, что виден больше чем наполовину (IntersectionObserver: не зависит от направления RTL/LTR).
import { RiArrowLeftSLine, RiArrowRightSLine } from '@remixicon/react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { track } from '@/shared/analytics';
import { Button, Icon } from '@/shared/ui';

export interface LimitCarouselProps {
  slides: readonly { key: string; node: ReactNode }[];
  /** Слайд при открытии — лимит текущей заявки (последний). */
  initialIndex?: number;
  /** Активный слайд сменился — экран показывает покупки этого лимита. */
  onActiveChange: (index: number) => void;
}

export function LimitCarousel({ slides, initialIndex = 0, onActiveChange }: LimitCarouselProps) {
  const { t } = useTranslation();
  const track$ = useRef<HTMLDivElement>(null);
  const refs = useRef<(HTMLElement | null)[]>([]);
  const [active, setActive] = useState(initialIndex);
  const activeRef = useRef(initialIndex);
  const count = slides.length;

  // Открыть на лимите текущей заявки — без анимации, до наблюдения за слайдами.
  useEffect(() => {
    // scrollIntoView, а не scrollLeft: в RTL отсчёт scrollLeft у браузеров разный.
    refs.current[initialIndex]?.scrollIntoView({ behavior: 'auto', inline: 'center', block: 'nearest' });
    // Только при монтировании.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const root = track$.current;
    if (!root || count < 2 || typeof IntersectionObserver === 'undefined') return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          const index = refs.current.indexOf(e.target as HTMLElement);
          if (index < 0) continue;
          if (activeRef.current === index) continue;
          activeRef.current = index;
          setActive(index);
          onActiveChange(index);
          track('home_limit_switched', { position: index + 1, count });
        }
      },
      { root, threshold: 0.6 },
    );
    for (const el of refs.current) if (el) observer.observe(el);
    return () => observer.disconnect();
  }, [count, onActiveChange]);

  const go = (index: number) => {
    const reduce = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    refs.current[index]?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', inline: 'center', block: 'nearest' });
  };

  if (count < 2) return <>{slides[0]?.node}</>;

  return (
    <div role="region" aria-roledescription="carousel" aria-label={t('home.limit.slides')} className="flex flex-col gap-3">
      <div className="relative">
        <div ref={track$} tabIndex={0} className="scrollbar-none flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
          {slides.map((s, i) => (
            <section
              key={s.key}
              ref={(el) => {
                refs.current[i] = el;
              }}
              aria-roledescription="slide"
              aria-label={t('home.limit.position', { position: i + 1, total: count })}
              className="w-full shrink-0 snap-center px-2 sm:px-12"
            >
              {s.node}
            </section>
          ))}
        </div>
        {/* Стрелки — только на компьютере (на телефоне свайп); направленные иконки зеркалятся в RTL. */}
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="absolute start-0 top-1/2 hidden size-11 -translate-y-1/2 md:inline-flex"
          aria-label={t('home.limit.prev')}
          disabled={active === 0}
          onClick={() => go(active - 1)}
        >
          <Icon icon={RiArrowLeftSLine} />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="absolute end-0 top-1/2 hidden size-11 -translate-y-1/2 md:inline-flex"
          aria-label={t('home.limit.next')}
          disabled={active === count - 1}
          onClick={() => go(active + 1)}
        >
          <Icon icon={RiArrowRightSLine} />
        </Button>
      </div>
      <div className="flex justify-center gap-1">
        {slides.map((s, i) => (
          <button
            key={s.key}
            type="button"
            aria-label={t('home.limit.position', { position: i + 1, total: count })}
            aria-current={i === active ? 'true' : undefined}
            onClick={() => go(i)}
            className="flex size-6 items-center justify-center rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <span className={i === active ? 'size-2.5 rounded-full bg-primary' : 'size-2 rounded-full bg-muted-foreground/40'} />
          </button>
        ))}
      </div>
    </div>
  );
}
