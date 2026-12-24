import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';

import { signedIn, tr } from '../../../../../.storybook/story-helpers';
import { OrderUpload } from './order-upload';

const meta = {
  title: 'widgets/Purchases/OrderUpload',
  component: OrderUpload,
  args: { id: 'deal_cos_po', onClose: () => undefined },
  loaders: [async () => ({ api: await signedIn('client_on_schedule') })],
} satisfies Meta<typeof OrderUpload>;
export default meta;
type Story = StoryObj<typeof meta>;

// Портал показываем по одному окну на историю, чтобы фокус не перехватывали соседние варианты.
export const Form: Story = {
  name: 'Бланк и подписанный заказ',
  globals: { locale: 'en', theme: 'light' },
};

export const Required: Story = {
  name: 'Отправка без файла',
  globals: { locale: 'ar', theme: 'light' },
  play: async () => {
    const form = within(await within(document.body).findByRole('dialog'));
    await userEvent.click(form.getByRole('button', { name: tr('purchases.upload_po') }));
    await expect(form.getByRole('group', { name: tr('purchases.signed_order') })).toHaveFocus();
    await expect(form.getByRole('alert')).toHaveTextContent(tr('purchases.signed_order_required'));
  },
};

export const Attached: Story = {
  name: 'Файл выбран и ждёт отправки',
  globals: { locale: 'en', theme: 'dark' },
  play: async () => {
    const dialog = await within(document.body).findByRole('dialog');
    const input = dialog.querySelector<HTMLInputElement>('input[type=file]')!;
    await userEvent.upload(input, new File(['order'], 'order.pdf', { type: 'application/pdf' }));
    await expect(within(dialog).getByText('order.pdf')).toBeVisible();
  },
};

export const Mobile: Story = {
  name: 'Бланк на телефоне',
  globals: { locale: 'ar', theme: 'dark', viewport: { value: 'mobile360', isRotated: false } },
};
