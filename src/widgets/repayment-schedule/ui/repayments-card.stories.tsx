// Блок «График платежей» (D-102): просроченный взнос первым, только предстоящие, пусто; панель истории и детали
// взноса. Блок — в матрице AR/EN × light/dark; панель — портал, одна копия (язык и тема из глобалов).
import type { ParseKeys } from 'i18next';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import { matrix } from '../../../../.storybook/decorators';
import { signedIn, tr } from '../../../../.storybook/story-helpers';
import type { Installment, RepaymentSchedule } from '@/entities/repayment';
import { setAnalyticsProviders, type CapturedEvent } from '@/shared/analytics';
import { createI18n, formatDateLong, formatDateShort } from '@/shared/i18n';
import { now, toDate } from '@/shared/lib';

import { RepaymentsCard } from './repayments-card';

const DAY = 86_400_000;
const date = (days: number) => toDate(now() + 3 * 3_600_000 + days * DAY).toISOString().slice(0, 10);
const item = (n: number, days: number, status: Installment['status']): Installment => ({
  id: `i${n}`,
  deal_id: 'deal_crp_1',
  reference: `DEAL-1-${n}`,
  supplier_name: 'Al Noor Trading',
  due_date: date(days),
  amount: { amount_minor: 1_000_000, currency: 'SAR' },
  status,
  ...(status === 'paid' ? { paid_at: toDate(now() + (days - 2) * DAY).toISOString() } : {}),
});
const withOverdue: RepaymentSchedule = { installments: [item(1, -35, 'paid'), item(2, -5, 'overdue'), item(3, 25, 'upcoming'), item(4, 55, 'upcoming')] };
const onlyUpcoming: RepaymentSchedule = { installments: [item(1, 12, 'upcoming'), item(2, 42, 'upcoming'), item(3, 72, 'upcoming')] };
const empty: RepaymentSchedule = { installments: [] };
const partiallyPaid: RepaymentSchedule = {
  installments: [
    {
      ...item(1, -35, 'overdue'),
      transactions: [
        { date: date(-7), amount: { amount_minor: 150_000, currency: 'SAR' } },
        { date: date(-15), amount: { amount_minor: 200_000, currency: 'SAR' } },
      ],
    },
    item(2, -25, 'overdue'),
    item(3, -15, 'overdue'),
    item(4, -5, 'overdue'),
    item(5, 5, 'upcoming'),
  ],
};

const meta = { title: 'widgets/RepaymentSchedule', component: RepaymentsCard, args: { schedule: withOverdue, company: 'Marjan Cosmetics' } } satisfies Meta<typeof RepaymentsCard>;
export default meta;
type Story = StoryObj<typeof meta>;

function panels(canvasElement: HTMLElement) {
  return Array.from(canvasElement.querySelectorAll<HTMLElement>('[data-matrix]')).map((el) => {
    const i18n = createI18n(el.getAttribute('lang') === 'en' ? 'en' : 'ar');
    return { el, c: within(el), t: (key: ParseKeys, values?: Record<string, unknown>): string => i18n.t(key, values ?? {}) };
  });
}

async function expectInlineActions(list: HTMLElement) {
  const rows = within(list).getAllByRole('listitem');
  await expect(rows.length).toBeGreaterThan(1);
  await expect(list.querySelector('[data-slot=separator]')).toBeNull();
  for (const row of rows) {
    const pay = within(row).queryByRole('link');
    if (!pay) continue;
    const detailsBox = within(row).getByRole('button').getBoundingClientRect();
    const payBox = pay.getBoundingClientRect();
    await expect(payBox.top).toBeLessThan(detailsBox.bottom);
    await expect(payBox.bottom).toBeGreaterThan(detailsBox.top);
  }
}

export const OverdueFirst: Story = {
  name: 'Срок платежа прошёл — первая строка с красной датой и кнопкой оплаты',
  ...matrix,
  render: (args) => (
    <div className="w-full max-w-72">
      <RepaymentsCard {...args} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    for (const { el, c, t } of panels(canvasElement)) {
      await expect(c.getByRole('heading', { name: t('home.payments.title') })).toBeVisible();
      await expect(c.queryByRole('status')).toBeNull();
      await expectInlineActions(c.getByRole('list'));
      const firstRow = within(c.getAllByRole('listitem')[0]!);
      await expect(firstRow.getByRole('button')).toHaveAccessibleName(new RegExp(t('home.payments.status.overdue')));
      const lang = el.lang === 'en' ? 'en' : 'ar';
      const dateLabel = firstRow.getByText(formatDateShort(withOverdue.installments[1]!.due_date, lang));
      const amountLabel = firstRow.getByText('10,000');
      await expect(dateLabel).toHaveClass('text-destructive');
      await expect(amountLabel.getBoundingClientRect().bottom).toBeLessThanOrEqual(dateLabel.getBoundingClientRect().top);
      // У просроченного — «Как оплатить», без «Написать нам» (Кирилл 2026-12-03).
      const pay = firstRow.getByRole('link', { name: t('repayments.how_to_pay.cta') });
      const dueDate = formatDateLong(withOverdue.installments[1]!.due_date, lang);
      await expect(decodeURIComponent(pay.getAttribute('href') ?? '')).toContain(dueDate);
      await expect(pay.getAttribute('href')).not.toContain('DEAL-');
      await expect(c.queryByRole('link', { name: t('home.manager.cta') })).toBeNull();
      // Выделенный и ещё два — оплаченный на главной не показывается (D-105).
      await expect(c.getAllByRole('listitem')).toHaveLength(3);
      await expect(firstRow.getByRole('button').querySelector('svg')).toBeNull();
      await expect(c.getByRole('button', { name: t('purchases.view_all') })).toHaveAttribute('data-variant', 'secondary');
      // Кнопки «История платежей» на главной нет (Кирилл 2026-11-30).
      await expect(c.queryByRole('button', { name: t('repayments.history') })).toBeNull();
    }
  },
};

export const TwoOverdue: Story = {
  name: 'Два просроченных платежа — общий остаток с учётом внесений',
  ...matrix,
  args: { schedule: { installments: partiallyPaid.installments.slice(0, 2) } },
  play: async ({ canvasElement }) => {
    for (const { c } of panels(canvasElement)) {
      await expect(c.getByRole('status')).toHaveTextContent('16,500');
    }
  },
};

export const PartialPayments: Story = {
  name: 'Четыре просроченных платежа и общий остаток без будущих платежей',
  ...matrix,
  args: { schedule: partiallyPaid },
  play: async ({ canvasElement }) => {
    for (const { c, t } of panels(canvasElement)) {
      const total = c.getByRole('status');
      await expect(total).toHaveTextContent(t('repayments.overdue_total'));
      await expect(total).toHaveTextContent('36,500');
      const rows = c.getAllByRole('listitem');
      await expect(rows).toHaveLength(4);
      await expect(within(rows[0]!).getByRole('button')).toHaveTextContent('6,500');
      await expectInlineActions(c.getByRole('list'));
    }
  },
};

export const PartialPaymentDetails: Story = {
  name: 'Два внесения и остаток к оплате в деталях платежа',
  args: { schedule: partiallyPaid },
  loaders: [async () => ({ api: await signedIn('client_repaying') })],
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: /6,500/ }));
    const dialog = within(await within(document.body).findByRole('dialog', { name: tr('repayments.details.title') }));
    await expect(dialog.getByText('6,500')).toBeVisible();
    await expect(dialog.queryByText(partiallyPaid.installments[0]!.supplier_name)).toBeNull();
    const original = dialog.getByText(tr('repayments.details.original_amount'));
    await expect(original.nextElementSibling).toHaveTextContent('10,000');
    await expect(original.closest('dl')).toContainElement(dialog.getByText(tr('purchases.payment_deal')));
    const history = within(dialog.getByRole('table', { name: tr('repayments.details.transactions') }));
    await expect(history.getAllByRole('row')).toHaveLength(3);
    await expect(dialog.getAllByText('10,000')).toHaveLength(1);
    await expect(history.getByText('1,500')).toBeVisible();
    await expect(history.getByText('2,000')).toBeVisible();
  },
};

export const DueSoon: Story = {
  name: 'Ближайшие платежи — сегодня, через три и через четыре дня',
  ...matrix,
  args: {
    schedule: {
      installments: [
        item(1, 0, 'upcoming'),
        { ...item(2, 3, 'upcoming'), transactions: [{ date: date(-1), amount: { amount_minor: 150_000, currency: 'SAR' } }] },
        item(3, 4, 'upcoming'),
      ],
    },
  },
  play: async ({ canvasElement }) => {
    for (const { c } of panels(canvasElement)) {
      const rows = c.getAllByRole('listitem');
      const icons = rows.map((row) => row.querySelector('[data-slot="item-media"]'));
      await expect(icons[0]).toHaveClass('text-status-rejected', 'bg-status-rejected-muted');
      await expect(icons[1]).toHaveClass('text-status-rejected', 'bg-status-rejected-muted');
      await expect(icons[2]).toHaveClass('text-status-received', 'bg-status-received-muted');
      await expect(rows[1]).toHaveTextContent('8,500');
      await expect(c.queryByRole('status')).toBeNull();
    }
  },
};

export const UpcomingOnly: Story = {
  name: 'Только предстоящие — кнопка оплаты у ближайшего платежа',
  ...matrix,
  args: { schedule: onlyUpcoming },
  play: async ({ canvasElement }) => {
    for (const { c, t } of panels(canvasElement)) {
      // У выделенной статуса нет — кнопка «Как оплатить» (D-104); срока словами больше нет, только дата (A-085).
      await expect(c.getByRole('link', { name: t('repayments.how_to_pay.cta') })).toBeVisible();
      await expect(c.queryByText(t('repayments.due_in_days', { count: 12 }))).toBeNull();
      await expect(c.queryByText(t('home.payments.status.overdue'))).toBeNull();
      await expect(c.queryByText(t('repayments.overdue_total'))).toBeNull();
      await expect(c.queryByText(t('home.payments.status.upcoming'))).toBeNull();
      await expect(c.getAllByRole('listitem')).toHaveLength(3);
    }
  },
};

export const Empty: Story = {
  name: 'Взносов нет — график появится после выставления инвойса',
  ...matrix,
  args: { schedule: empty },
  play: async ({ canvasElement }) => {
    for (const { c, t } of panels(canvasElement)) {
      await expect(c.getByRole('heading', { name: t('home.payments.empty_title') })).toBeVisible();
      await expect(c.getByText(t('home.payments.empty'))).toBeVisible();
      await expect(c.getByRole('heading', { name: t('home.payments.title'), level: 2 })).toBeVisible();
      await expect(c.queryByRole('button', { name: t('repayments.history') })).toBeNull();
    }
  },
};

export const HistoryRowActions: Story = {
  name: 'Действия в строке платежа и доступность оплаты при фокусе',
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: tr('purchases.view_all') }));
    const dialog = within(await within(document.body).findByRole('dialog'));
    const overdue = within(dialog.getByRole('region', { name: tr('home.payments.status.overdue') }));
    await expect(overdue.queryByRole('heading')).toBeNull();
    const upcoming = within(dialog.getByRole('region', { name: tr('repayments.groups.upcoming') }));
    await expectInlineActions(upcoming.getByRole('list'));
    const first = within(upcoming.getAllByRole('listitem')[0]!);
    const trigger = first.getByRole('button');
    const pay = first.getByRole('link', { name: tr('repayments.how_to_pay.cta') });
    await waitFor(() => expect(pay).toBeVisible());
    await userEvent.hover(trigger);
    trigger.focus();
    await expect(pay).toBeVisible();
    await userEvent.tab();
    await expect(pay).toHaveFocus();
  },
};

export const DirectPaidDetails: Story = {
  name: 'Прямой вход в оплаченный платёж → назад в список',
  args: { initialCase: 'paid' },
  loaders: [async () => ({ api: await signedIn('client_repaying') })],
  play: async () => {
    const body = within(document.body);
    const details = within(await body.findByRole('dialog', { name: tr('repayments.details.title') }));
    await expect(details.queryByText(withOverdue.installments[0]!.supplier_name)).toBeNull();
    await expect(details.queryByText(tr('repayments.details.original_amount'))).toBeNull();
    await expect(details.queryByRole('link', { name: tr('repayments.how_to_pay.cta') })).toBeNull();
    details.getByRole('button', { name: tr('common.back') }).focus();
    await userEvent.keyboard('{Enter}');
    const history = within(await body.findByRole('dialog', { name: tr('purchases.all_payments') }));
    await expect(history.getByRole('heading', { name: tr('repayments.groups.paid') })).toBeVisible();
    await userEvent.click(history.getByRole('button', { name: tr('common.close') }));
    await waitFor(() => expect(body.queryByRole('dialog')).toBeNull());
  },
};

export const HistoryAndDetails: Story = {
  name: 'Карточка взноса → детали с «Как оплатить» (точка входа, D-104)',
  loaders: [
    async () => {
      const api = await signedIn('client_repaying');
      const deal = await api.deals.get(withOverdue.installments[1]!.deal_id);
      const events: CapturedEvent[] = [];
      return { purchaseDate: deal.created_at, events, restore: setAnalyticsProviders([{ capture: (e) => events.push(e) }]) };
    },
  ],
  play: async ({ canvasElement, loaded }) => {
    const { events, restore, purchaseDate } = loaded as { purchaseDate: string; events: CapturedEvent[]; restore: () => void };
    const body = within(document.body);
    try {
      // Нажатие на карточку (первая — выделенный просроченный взнос) открывает детали.
      const card = within(canvasElement).getAllByRole('button', { name: new RegExp('10,000') })[0]!;
      // На телефоне шторка грузится лениво — кликаем, пока окно не откроется.
      const dialog = await waitFor(
        async () => {
          if (!body.queryByRole('dialog')) await userEvent.click(card);
          return body.getByRole('dialog');
        },
        { timeout: 5000 },
      );
      const d = within(dialog);
      await expect(d.queryByText(withOverdue.installments[1]!.supplier_name)).toBeNull();
      await expect(d.queryByText(tr('repayments.details.original_amount'))).toBeNull();
      await expect(d.queryByRole('table')).toBeNull();
      // «Как оплатить» — точка входа в WhatsApp с датой платежа и компанией (D-104).
      const pay = await d.findByRole('link', { name: tr('repayments.how_to_pay.cta') });
      const lang = document.documentElement.lang === 'en' ? 'en' : 'ar';
      await expect(decodeURIComponent(pay.getAttribute('href') ?? '')).toContain(formatDateLong(withOverdue.installments[1]!.due_date, lang));
      await expect(pay.getAttribute('href')).not.toContain('DEAL-');
      await expect(await d.findByText(formatDateShort(purchaseDate, lang))).toBeVisible();
      await expect(dialog).not.toHaveTextContent(/IBAN|SA\d{20}/);
      // Просроченный: без подсказки с «Написать нам», номера платежа в деталях нет (Кирилл 2026-12-03).
      await expect(d.queryByRole('link', { name: tr('home.manager.cta') })).toBeNull();
      await expect(d.queryByText(tr('repayments.details.reference'))).toBeNull();
      const overdueStatus = d.getByText(tr('repayments.overdue'));
      await expect(overdueStatus).toBeVisible();
      await expect(overdueStatus.querySelector('[data-slot="pulse-dot"][data-tone="destructive"]')).toBeVisible();
      await expect(overdueStatus.previousElementSibling).toHaveTextContent('10,000');
      await expect(getComputedStyle(overdueStatus).fontWeight).toBe('400');
      await expect(d.queryByText(tr('repayments.overdue_days', { count: 5 }))).toBeNull();
      // Открыто с главной — без «Назад к истории».
      await expect(d.queryByRole('button', { name: tr('repayments.details.back') })).toBeNull();
      const names = events.map((e) => e.name);
      await expect(names).not.toContain('repayment_history_opened');
      await expect(events.find((e) => e.name === 'repayment_details_opened')?.props).toEqual({ status: 'overdue', source: 'home' });
    } finally {
      restore();
    }
  },
};
