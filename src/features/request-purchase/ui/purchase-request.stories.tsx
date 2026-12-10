import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import { tr } from '../../../../.storybook/story-helpers';
import { Toaster } from '@/shared/ui';
import { network } from '@/shared/lib';

import { PurchaseRequest } from './purchase-request';

const sar = (amount: number) => ({ amount_minor: amount * 100, currency: 'SAR' as const });
const limit = { approved: sar(150_000), used: sar(42_500) };

const meta = {
  title: 'features/RequestPurchase',
  component: PurchaseRequest,
  args: { limit },
} satisfies Meta<typeof PurchaseRequest>;
export default meta;
type Story = StoryObj<typeof meta>;

const body = () => within(document.body);

/**
 * Открыть форму. На телефонной ширине шторка (vaul) грузится лениво: пока модуль не загружен, клик по триггеру
 * ничего не открывает — кликаем повторно, пока окно не появится (как в истории ResponsiveDialog/MobileFocus).
 */
async function openForm(canvasElement: HTMLElement): Promise<HTMLElement> {
  const cta = within(canvasElement).getByRole('button', { name: tr('home.purchase.cta') });
  return waitFor(
    async () => {
      if (!body().queryByRole('dialog')) await userEvent.click(cta);
      return body().getByRole('dialog');
    },
    { timeout: 5000 },
  );
}

export const Closed: Story = { name: 'Кнопка «Новая покупка»' };

export const Errors: Story = {
  name: 'Проверка имени и обязательной квотации',
  play: async ({ canvasElement }) => {
    const d = within(await openForm(canvasElement));
    const supplier = d.getByLabelText(tr('home.purchase.supplier'));
    await userEvent.click(d.getByRole('button', { name: tr('home.purchase.submit') }));
    await expect(supplier).toHaveFocus();
    await expect(d.getByText(tr('home.purchase.supplier_error'))).toBeVisible();
    await expect(d.getByText(tr('home.purchase.quotation_required'))).toBeVisible();
    await userEvent.type(supplier, 'A');
    await expect(d.getByText(tr('home.purchase.supplier_short'))).toBeVisible();
  },
};

export const Retry: Story = {
  decorators: [
    (Story) => (
      <>
        <Story />
        <Toaster />
      </>
    ),
  ],
  name: 'Ошибка отправки и повтор с выбранной квотацией',
  play: async ({ canvasElement }) => {
    const dialog = await openForm(canvasElement);
    const d = within(dialog);
    await userEvent.type(d.getByLabelText(tr('home.purchase.supplier')), 'Al Noor Trading');
    await userEvent.upload(dialog.querySelector<HTMLInputElement>('input[type=file]')!, new File(['quote'], 'quote.pdf', { type: 'application/pdf' }));
    const submit = d.getByRole('button', { name: tr('home.purchase.submit') });
    network.simulateOffline(true);
    try {
      await userEvent.click(submit);
      await waitFor(() => expect(body().getByText(tr('home.purchase.error'))).toBeVisible());
      await expect(d.getByText('quote.pdf')).toBeVisible();
    } finally {
      network.simulateOffline(false);
    }
    await userEvent.click(submit);
    await waitFor(() => expect(body().queryByRole('dialog')).toBeNull());
  },
};
