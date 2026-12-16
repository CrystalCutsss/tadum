import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';

import { matrix } from '../../../../../.storybook/decorators';
import { signedIn } from '../../../../../.storybook/story-helpers';
import { PurchaseDetailsContent } from './purchase-panel';
import { Purchases } from './purchases';

const meta = {
  title: 'widgets/Purchases',
  component: Purchases,
  loaders: [async () => ({ api: await signedIn('client_repaying') })],
  ...matrix,
} satisfies Meta<typeof Purchases>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Table: Story = {
  name: 'Таблица сделок — номер в отдельной колонке и полная дата создания',
  globals: { viewport: { value: 'desktop1280', isRotated: false } },
};

export const Cards: Story = {
  name: 'Карточки сделок — дата в заголовке',
  globals: { viewport: { value: 'mobile360', isRotated: false } },
};

export const Details: Story = {
  name: 'Детали сделки с графиком платежей',
  render: () => <PurchaseDetailsContent id="deal_crp_1" />,
  play: async ({ canvasElement }) => {
    for (const panel of canvasElement.querySelectorAll<HTMLElement>('[data-matrix]')) {
      await expect(await within(panel).findByText(/60,000/)).toBeVisible();
      await expect(within(panel).getAllByRole('term')).toHaveLength(4);
    }
  },
};
