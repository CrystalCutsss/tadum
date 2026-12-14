// /c/home против мока (D-105, бриф TD-002 §12b): лимит по центру, «Покупки» и «Платежи»; два лимита (client_repaying),
// первая покупка, покупок нет (client_active), загрузка и ошибка. Экран целиком — одна копия (язык и тема из глобалов);
// блоки в матрице — в историях виджетов.
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import { signedIn, tr } from '../../../.storybook/story-helpers';
import { withRouter, withTheme } from '../../../.storybook/decorators';
import { supportWhatsappUrl } from '@/shared/config';
import { storage } from '@/shared/lib';

import { ClientHome } from './client-home';

const meta = {
  title: 'pages/ClientHome',
  component: ClientHome,
  decorators: [withRouter('/c/home'), withTheme],
  loaders: [
    async () => {
      storage.remove('status:last_seen');
      storage.remove('status:banner_dismissed');
      return { api: await signedIn('client_active') };
    },
  ],
} satisfies Meta<typeof ClientHome>;
export default meta;
type Story = StoryObj<typeof meta>;

export const NoPurchasesYet: Story = {
  name: 'client_active — один лимит, платежей нет: лимит доступен полностью',
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await waitFor(() => expect(c.getByRole('heading', { name: tr('limit.available') })).toBeVisible());
    await expect(canvasElement).toHaveTextContent('150,000');
    await expect(c.getByRole('button', { name: tr('home.purchase.cta') })).toBeVisible();
    // Вместо «Покупок» — инструкция из трёх шагов (A-086).
    const howTo = c.getByRole('heading', { name: tr('home.how_to_buy.title') }).closest('section')!;
    await expect(within(howTo).getAllByRole('listitem')).toHaveLength(3);
    // Кнопки в инструкции нет (Кирилл 2026-11-30).
    await expect(within(howTo).queryByRole('link')).toBeNull();
    await waitFor(() => expect(c.getByText(tr('home.payments.empty'))).toBeVisible());
    // Ни слайдера (убран, A-084), ни карточки первого визита, ни «Договор и документы» (D-105).
    await expect(c.queryByRole('region', { name: tr('home.limit.slides') })).toBeNull();
    await expect(c.queryByRole('link', { name: tr('home.docs_link') })).toBeNull();
  },
};

export const TwoLimits: Story = {
  name: 'client_repaying — два лимита: показан лимит текущей заявки, его покупки, платежи общие',
  loaders: [async () => ({ api: await signedIn('client_repaying') })],
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    // Слайдер убран (A-084): одна карточка — лимит текущей (второй) заявки, доступно 55,000.
    await waitFor(() => expect(c.getByRole('heading', { name: tr('limit.temporarily_unavailable') })).toBeVisible());
    await expect(c.queryByRole('region', { name: tr('home.limit.slides') })).toBeNull();
    await expect(canvasElement).toHaveTextContent('55,000');
    // История включает сделки обеих заявок.
    await expect(await c.findByRole('heading', { name: tr('purchases.title') })).toBeVisible();
    await expect(c.queryByRole('heading', { name: tr('home.how_to_buy.title') })).toBeNull();
    await expect(c.getAllByRole('row')).toHaveLength(4);
    // Платежи — общие: взнос первого лимита со сроком в прошлом выделен первым.
    await waitFor(() => expect(c.getByRole('button', { name: new RegExp(tr('home.payments.status.overdue')) })).toBeVisible());
  },
};

export const FirstPurchase: Story = {
  name: 'client_first_purchase — платежи: срок прошёл выделен, ещё два',
  loaders: [async () => ({ api: await signedIn('client_first_purchase') })],
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await waitFor(() => expect(canvasElement).toHaveTextContent('70,000'));
    await waitFor(() => expect(c.getByRole('heading', { name: tr('home.payments.title') })).toBeVisible());
    await expect(c.getByRole('button', { name: new RegExp(tr('home.payments.status.overdue')) })).toBeVisible();
  },
};

export const LoadFailed: Story = {
  name: 'Ошибка загрузки — «Повторить» и поддержка',
  loaders: [
    async () => {
      const api = await signedIn('client_active');
      api.demo!.setNetwork('error');
      return { api };
    },
  ],
  play: async ({ canvasElement, loaded }) => {
    const c = within(canvasElement);
    await waitFor(() => expect(c.getByRole('button', { name: tr('common.retry') })).toBeVisible(), { timeout: 5000 });
    (loaded as { api: { demo?: { setNetwork: (m: 'ok') => void } } }).api.demo!.setNetwork('ok');
  },
};

export const Loading: Story = {
  name: 'Загрузка — скелетон (ответ лимитов придержан)',
  loaders: [
    async () => {
      const api = await signedIn('client_active');
      // В Storybook мок без задержек: придерживаем LimitPort.list до конца play.
      const limitPort = api.limit as unknown as { list: () => Promise<unknown> };
      const original = limitPort.list;
      let release!: () => void;
      const gate = new Promise<void>((resolve) => (release = resolve));
      limitPort.list = async () => {
        await gate;
        return original.call(api.limit);
      };
      return { api, restore: () => ((limitPort.list = original), release()) };
    },
  ],
  play: async ({ canvasElement, loaded }) => {
    try {
      await waitFor(() => expect(canvasElement.querySelector('[aria-busy="true"]')).not.toBeNull());
      await expect(within(canvasElement).queryByRole('heading', { name: tr('limit.available') })).toBeNull();
    } finally {
      (loaded as { restore: () => void }).restore();
    }
  },
};

export const BlockedWithOverdue: Story = {
  name: 'Заблокирован и есть просрочка — лимит, сделки и график на главной',
  loaders: [async () => { const api = await signedIn('client_first_purchase'); api.demo!.uwReject(); }],
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await expect(await c.findByRole('button', { name: new RegExp(tr('home.payments.status.overdue')) })).toBeVisible();
    await expect(c.queryByText(tr('limit.available'))).toBeNull();
    await expect(c.queryByText(tr('purchases.blocked'))).toBeNull();
    await expect(c.getByRole('heading', { name: tr('limit.temporarily_unavailable') })).toBeVisible();
    await expect(c.getByRole('table', { name: tr('purchases.title') })).toBeVisible();
    await expect(c.queryByRole('button', { name: tr('home.purchase.cta') })).toBeNull();
    await expect(c.getAllByRole('listitem')).toHaveLength(3);
  },
};

export const Blocked: Story = {
  name: 'Заблокирован без просрочки — контакты поддержки',
  loaders: [async () => { const api = await signedIn('client_active'); api.demo!.uwReject(); }],
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await expect(await c.findByRole('heading', { name: tr('purchases.blocked') })).toBeVisible();
    await expect(c.getByRole('link', { name: tr('application.cancelled.contact') })).toHaveAttribute('href', supportWhatsappUrl());
    await expect(c.queryByRole('button', { name: tr('home.purchase.cta') })).toBeNull();
  },
};

export const PurchasesRetry: Story = {
  name: 'Ошибка истории покупок: платежи доступны, повтор восстанавливает историю',
  loaders: [async () => {
    const api = await signedIn('client_repaying');
    const page = api.deals.page.bind(api.deals);
    api.deals.page = () => Promise.reject(new Error('unavailable'));
    return { restore: () => { api.deals.page = page; } };
  }],
  play: async ({ canvasElement, loaded }) => {
    const c = within(canvasElement);
    const restore = (loaded as { restore: () => void }).restore;
    try {
      await expect(await c.findByText(tr('purchases.load_error'))).toBeVisible();
      await expect(await c.findByRole('heading', { name: tr('home.payments.title') })).toBeVisible();
      restore();
      await userEvent.click(c.getByRole('button', { name: tr('common.retry') }));
      await expect(await c.findByRole('heading', { name: tr('purchases.title') })).toBeVisible();
    } finally { restore(); }
  },
};

export const PaymentsRetry: Story = {
  name: 'Ошибка платежей: история покупок доступна, новая покупка ждёт проверки долга',
  loaders: [async () => {
    const api = await signedIn('client_on_schedule');
    const schedule = api.repayment.getSchedule.bind(api.repayment);
    api.repayment.getSchedule = () => Promise.reject(new Error('unavailable'));
    return { restore: () => { api.repayment.getSchedule = schedule; } };
  }],
  play: async ({ canvasElement, loaded }) => {
    const c = within(canvasElement);
    const restore = (loaded as { restore: () => void }).restore;
    try {
      await expect(await c.findByText(tr('purchases.payments_error'))).toBeVisible();
      await expect(await c.findByRole('heading', { name: tr('purchases.title') })).toBeVisible();
      await expect(c.queryByRole('button', { name: tr('home.purchase.cta') })).toBeNull();
      restore();
      await userEvent.click(c.getByRole('button', { name: tr('common.retry') }));
      await expect(await c.findByText(tr('purchases.inactive'))).toBeVisible();
      await waitFor(() => expect(c.getByRole('button', { name: tr('home.purchase.cta') })).toBeVisible());
      await userEvent.click(c.getByRole('button', { name: tr('purchases.inactive') }));
      const archive = within(await within(document.body).findByRole('dialog'));
      await expect(archive.getByText(tr('purchases.stage.cancelled'), { exact: true })).toBeVisible();
      await expect(archive.queryByRole('button', { name: tr('home.purchase.cta') })).toBeNull();
    } finally { restore(); }
  },
};
