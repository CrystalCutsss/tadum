// Блок «Покупки» (D-105): карточки с горизонтальной прокруткой и пустое состояние с тремя шагами — матрица AR/EN × light/dark.
import type { ParseKeys } from 'i18next';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';

import { matrix } from '../../../../.storybook/decorators';
import type { Deal } from '@/shared/api';
import { createI18n } from '@/shared/i18n';

import { PurchasesBlock } from './purchases-block';

const sar = (amount: number) => ({ amount_minor: amount * 100, currency: 'SAR' as const });
const deal = (id: string, stage: Deal['stage'], amount: number, outstanding: number, paid_at?: string): Deal => ({
  id,
  application_id: 'app_1',
  supplier_id: 'sup_1',
  supplier_name: id === 'd3' ? 'Riyadh Packaging Co.' : 'Al Noor Trading',
  amount: sar(amount),
  stage,
  outstanding: sar(outstanding),
  ...(paid_at ? { paid_at } : {}),
});

const meta = { title: 'widgets/ClientHome/Purchases', component: PurchasesBlock, ...matrix } satisfies Meta<typeof PurchasesBlock>;
export default meta;
type Story = StoryObj<typeof meta>;

function panels(canvasElement: HTMLElement) {
  return Array.from(canvasElement.querySelectorAll<HTMLElement>('[data-matrix]')).map((el) => {
    const i18n = createI18n(el.getAttribute('lang') === 'en' ? 'en' : 'ar');
    return { el, c: within(el), t: (key: ParseKeys): string => i18n.t(key) };
  });
}

export const WithPurchases: Story = {
  name: 'Покупки — в работе первыми, затем оплаченные; статусы одним словом, «Оплачено 19 Nov»',
  args: {
    deals: [
      deal('d1', 'payment_done', 30_000, 30_000, '2026-11-19T10:00:00+03:00'),
      deal('d2', 'approved', 15_000, 15_000),
      deal('d3', 'repaid', 12_000, 0, '2026-08-01T10:00:00+03:00'),
    ],
  },
  play: async ({ canvasElement }) => {
    for (const { c, t } of panels(canvasElement)) {
      const items = c.getAllByRole('listitem');
      await expect(items).toHaveLength(3);
      await expect(items[0]).toHaveTextContent(t('home.purchases.status.approved'));
      // Оплаченная поставщику с остатком — «Погашается», без суммы остатка; полностью погашенная — «Погашено».
      await expect(items[1]).toHaveTextContent(t('home.purchases.status.repaying'));
      await expect(items[1]).not.toHaveTextContent(/30,000.*30,000/);
      await expect(items[2]).toHaveTextContent(t('home.purchases.status.repaid'));
      await expect(c.getByRole('list')).toHaveAttribute('tabindex', '0');
    }
  },
};

export const Empty: Story = {
  name: 'Покупок нет — три шага «Как оформить покупку»',
  args: { deals: [] },
  play: async ({ canvasElement }) => {
    for (const { c, t } of panels(canvasElement)) {
      await expect(c.getByText(t('home.purchases.empty_title'))).toBeVisible();
      await expect(c.getAllByRole('listitem')).toHaveLength(3);
    }
  },
};
