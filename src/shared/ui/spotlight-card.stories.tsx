import type { Meta, StoryObj } from '@storybook/react-vite';
import { useTranslation } from 'react-i18next';
import { expect, userEvent, waitFor } from 'storybook/test';

import { matrix } from '../../../.storybook/decorators';
import { T } from '../../../.storybook/t';
import { formatDateShort, formatMoney, type Language } from '../i18n';
import { Button } from './button';
import { RiErrorWarningLine } from '@remixicon/react';
import { RiTimeLine } from './icon/status-icons';
import { Icon } from './icon/icon';
import { Ltr } from './ltr';
import { SpotlightCard, type SpotlightCardTone } from './spotlight-card';

const meta = { title: 'shared/ui/SpotlightCard', component: SpotlightCard, ...matrix } satisfies Meta<typeof SpotlightCard>;
export default meta;
type Story = StoryObj<typeof meta>;

const TODAY = '2026-11-30T09:00:00Z';

/** Карточка активного платежа ≈ 176 × 288: дата сверху, сумма, статус и кнопка внизу. */
function PaymentCard({ tone, due }: { tone: SpotlightCardTone; due: string }) {
  const { i18n } = useTranslation();
  const lang = i18n.language as Language;
  const overdue = tone === 'overdue';
  return (
    <SpotlightCard tone={tone} className="flex h-72 w-44 flex-col p-4">
      <p className="text-sm font-medium text-on-spotlight-muted">{formatDateShort(due, lang, TODAY)}</p>
      <p className="mt-2 text-2xl font-semibold text-on-spotlight">
        <Ltr>{formatMoney(12500, lang)}</Ltr>
      </p>
      <div className="mt-auto flex flex-col items-start gap-3">
        <span className="inline-flex items-center gap-1 text-sm font-medium text-on-spotlight">
          <Icon icon={overdue ? RiErrorWarningLine : RiTimeLine} className="size-4" />
          <T k={overdue ? 'home.payments.status.overdue' : 'home.payments.status.upcoming'} />
        </span>
        <Button variant="inverse" className="w-full">
          <T k="repayments.how_to_pay.cta" />
        </Button>
      </div>
    </SpotlightCard>
  );
}

/**
 * Карточка активного платежа (brand — глубокий синий) и просроченного (overdue — тёплый кирпично-красный).
 * Наведение: мягкое белое пятно следует за указателем, бордер светится рядом с пятном; нажатие — вспышка.
 * Фокус клавиатуры на кнопке подсвечивает пятно над ней. Текст белый и белый 85 % — AA и под пятном.
 */
export const Default: Story = {
  render: () => (
    <div className="flex flex-wrap gap-4">
      <PaymentCard tone="brand" due="2026-12-05" />
      <PaymentCard tone="overdue" due="2026-11-20" />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const cards = canvasElement.querySelectorAll<HTMLElement>('[data-slot="spotlight-card"]');
    await expect(cards).toHaveLength(8);
    const [brand, overdue] = cards;
    await expect(getComputedStyle(brand!).backgroundColor).not.toBe(getComputedStyle(overdue!).backgroundColor);
    await expect(getComputedStyle(brand!).overflow).toBe('hidden');
    // Пятно выключено, пока нет указателя и фокуса.
    const light = brand!.querySelector<HTMLElement>('[data-slot="spotlight-card-light"]')!;
    await expect(Number(getComputedStyle(light).opacity)).toBe(0);
    // Фокус клавиатуры на кнопке зажигает пятно (и бордер у пятна).
    await userEvent.tab();
    await waitFor(() => expect(Number(light.style.opacity)).toBeGreaterThan(0));
  },
};

/** Плотная раскладка: ряд карточек с прокруткой, как в секции «Платежи». */
export const Row: Story = {
  render: () => (
    <div className="flex gap-3 overflow-x-auto">
      <PaymentCard tone="overdue" due="2026-11-20" />
      <PaymentCard tone="brand" due="2026-12-05" />
    </div>
  ),
};
