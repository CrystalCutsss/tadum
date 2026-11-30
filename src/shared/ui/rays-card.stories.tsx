import type { Meta, StoryObj } from '@storybook/react-vite';
import { RiErrorWarningLine } from '@remixicon/react';
import { useTranslation } from 'react-i18next';
import { expect, waitFor } from 'storybook/test';

import { matrix } from '../../../.storybook/decorators';
import { T } from '../../../.storybook/t';
import { formatDateShort, formatMoney, type Language } from '../i18n';
import { Button } from './button';
import { Icon } from './icon/icon';
import { RiTimeLine } from './icon/status-icons';
import { Ltr } from './ltr';
import { RaysCard, type RaysCardTone } from './rays-card';

const meta = { title: 'shared/ui/RaysCard', component: RaysCard, ...matrix } satisfies Meta<typeof RaysCard>;
export default meta;
type Story = StoryObj<typeof meta>;

const TODAY = '2026-11-30T09:00:00Z';

/**
 * Карточка активного платежа ≈ 210 × 300: сверху статус и дата, в углу круглая иконка статуса, внизу сумма
 * и белая кнопка. Лучи идут от самого верха до ≈ 65 % высоты; под статусом и датой — скрим цвета поверхности
 * (у иконки слабее), к сумме и кнопке слой шейдера приглушён маской.
 */
function PaymentCard({ tone, due, paused }: { tone: RaysCardTone; due: string; paused?: boolean }) {
  const { i18n } = useTranslation();
  const lang = i18n.language as Language;
  const overdue = tone === 'overdue';
  return (
    <RaysCard as="article" tone={tone} paused={paused} className="flex h-75 w-52 flex-col p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="flex flex-col gap-0.5">
          <p className="text-sm font-medium text-on-rays">
            <T k={overdue ? 'home.payments.status.overdue' : 'home.payments.status.upcoming'} />
          </p>
          <p className="text-sm text-on-rays-muted">{formatDateShort(due, lang, TODAY)}</p>
        </div>
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-on-rays/15 text-on-rays">
          <Icon icon={overdue ? RiErrorWarningLine : RiTimeLine} className="size-4" />
        </span>
      </div>
      <div className="mt-auto flex flex-col gap-3">
        <p className="text-2xl font-semibold text-on-rays">
          <Ltr>{formatMoney(12500, lang)}</Ltr>
        </p>
        <Button variant="inverse" className="w-full">
          <T k="repayments.how_to_pay.cta" />
        </Button>
      </div>
    </RaysCard>
  );
}

/**
 * Активный платёж (brand — синие лучи: кобальт и лёд) и просроченный (overdue — тёплые красно-оранжевые).
 * Поверхность почти чёрная, одинаковая в светлой и тёмной теме, без тени; на указатель не реагирует.
 */
export const Default: Story = {
  render: () => (
    <div className="flex flex-wrap gap-4">
      <PaymentCard tone="brand" due="2026-12-05" />
      <PaymentCard tone="overdue" due="2026-11-20" />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const cards = canvasElement.querySelectorAll<HTMLElement>('[data-slot="rays-card"]');
    await expect(cards).toHaveLength(8);
    const [brand, overdue, , , darkBrand] = cards;
    // Поверхность одинакова в светлой и тёмной теме, у тонов — разная.
    await expect(getComputedStyle(brand!).backgroundColor).toBe(getComputedStyle(darkBrand!).backgroundColor);
    await expect(getComputedStyle(brand!).backgroundColor).not.toBe(getComputedStyle(overdue!).backgroundColor);
    await expect(getComputedStyle(brand!).overflow).toBe('hidden');
    // Без тени (Кирилл 2026-11-30); скрим верхней строки — градиент ::after, у слоя шейдера — маска к низу.
    await expect(getComputedStyle(brand!).boxShadow).toBe('none');
    await expect(getComputedStyle(brand!, '::after').backgroundImage).toContain('linear-gradient');
    await expect(getComputedStyle(brand!.querySelector('[data-slot="rays-card-gl"]')!).maskImage).toContain('linear-gradient');
    // Статичные лучи (CSS) видны всегда, пока шейдер не нарисовал кадр.
    await expect(getComputedStyle(brand!, '::before').backgroundImage).toContain('repeating-linear-gradient');
    if (document.createElement('canvas').getContext('webgl2')) {
      // three.js грузится лениво; после первого кадра — canvas в слое и data-live на карточке.
      await waitFor(() => expect(brand!.querySelector('[data-slot="rays-card-gl"] canvas')).not.toBeNull(), { timeout: 10000 });
      await waitFor(() => expect(brand!.hasAttribute('data-live')).toBe(true), { timeout: 10000 });
    }
  },
};

/** Ряд карточек с прокруткой, как в секции «Платежи». */
export const Row: Story = {
  render: () => (
    <div className="flex gap-3 overflow-x-auto">
      <PaymentCard tone="overdue" due="2026-11-20" />
      <PaymentCard tone="brand" due="2026-12-05" />
    </div>
  ),
};

/**
 * Статичный кадр — так выглядит карточка при prefers-reduced-motion (шейдер сам рисует один кадр); здесь —
 * через paused.
 */
export const ReducedMotion: Story = {
  render: () => (
    <div className="flex flex-wrap gap-4">
      <PaymentCard tone="brand" due="2026-12-05" paused />
      <PaymentCard tone="overdue" due="2026-11-20" paused />
    </div>
  ),
};
