// Блок «График платежей» (D-102): просроченный взнос первым, только предстоящие, пусто; панель истории и детали
// взноса. Блок — в матрице AR/EN × light/dark; панель — портал, одна копия (язык и тема из глобалов).
import type { ParseKeys } from 'i18next';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import { matrix } from '../../../../.storybook/decorators';
import { tr } from '../../../../.storybook/story-helpers';
import type { Installment, RepaymentSchedule } from '@/entities/repayment';
import { setAnalyticsProviders, type CapturedEvent } from '@/shared/analytics';
import { createI18n } from '@/shared/i18n';
import { now, toDate } from '@/shared/lib';

import { RepaymentsCard } from './repayments-card';

const DAY = 86_400_000;
const date = (days: number) => toDate(now() + 3 * 3_600_000 + days * DAY).toISOString().slice(0, 10);
const item = (n: number, days: number, status: Installment['status']): Installment => ({
  id: `i${n}`,
  deal_id: 'deal_1',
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

const meta = { title: 'widgets/RepaymentSchedule', component: RepaymentsCard, args: { schedule: withOverdue, company: 'Marjan Cosmetics' } } satisfies Meta<typeof RepaymentsCard>;
export default meta;
type Story = StoryObj<typeof meta>;

function panels(canvasElement: HTMLElement) {
  return Array.from(canvasElement.querySelectorAll<HTMLElement>('[data-matrix]')).map((el) => {
    const i18n = createI18n(el.getAttribute('lang') === 'en' ? 'en' : 'ar');
    return { el, c: within(el), t: (key: ParseKeys, values?: Record<string, unknown>): string => i18n.t(key, values ?? {}) };
  });
}

export const OverdueFirst: Story = {
  name: 'Срок платежа прошёл — выделенная тёплая карточка: статус «Просрочен» и «Как оплатить», ещё два',
  ...matrix,
  play: async ({ canvasElement }) => {
    for (const { c, t } of panels(canvasElement)) {
      await expect(c.getByRole('heading', { name: t('home.payments.title') })).toBeVisible();
      // О просрочке — только статус одним словом (A-085).
      const badges = c.getAllByText(t('home.payments.status.overdue'));
      await expect(badges[0]).toBeVisible();
      // У просроченного — «Как оплатить», без «Написать нам» (Кирилл 2026-12-03).
      await expect(c.getByRole('link', { name: t('repayments.how_to_pay.cta') }).getAttribute('href')).toContain(encodeURIComponent('DEAL-1-2'));
      await expect(c.queryByRole('link', { name: t('home.manager.cta') })).toBeNull();
      // Выделенный и ещё два — оплаченный на главной не показывается (D-105).
      await expect(c.getAllByRole('listitem')).toHaveLength(3);
      // Кнопки «История платежей» на главной нет (Кирилл 2026-11-30).
      await expect(c.queryByRole('button', { name: t('repayments.history') })).toBeNull();
    }
  },
};

export const UpcomingOnly: Story = {
  name: 'Только предстоящие — выделенная синяя карточка с «Как оплатить», у остальных статус «Предстоит»',
  ...matrix,
  args: { schedule: onlyUpcoming },
  play: async ({ canvasElement }) => {
    for (const { c, t } of panels(canvasElement)) {
      // У выделенной статуса нет — кнопка «Как оплатить» (D-104); срока словами больше нет, только дата (A-085).
      await expect(c.getByRole('link', { name: t('repayments.how_to_pay.cta') })).toBeVisible();
      await expect(c.queryByText(t('repayments.due_in_days', { count: 12 }))).toBeNull();
      await expect(c.queryByText(t('home.payments.status.overdue'))).toBeNull();
      await expect(c.getAllByText(t('home.payments.status.upcoming')).length).toBeGreaterThan(0);
    }
  },
};

export const Empty: Story = {
  name: 'Взносов нет — график появится после оплаты поставщику',
  ...matrix,
  args: { schedule: empty },
  play: async ({ canvasElement }) => {
    for (const { c, t } of panels(canvasElement)) {
      await expect(c.getByRole('heading', { name: t('home.payments.empty_title') })).toBeVisible();
      await expect(c.getByText(t('home.payments.empty'))).toBeVisible();
      // Заголовок блока «Платежи» в пустом состоянии скрыт (Кирилл 2026-12-02).
      await expect(c.queryByRole('heading', { name: t('home.payments.title') })).toBeNull();
      await expect(c.queryByRole('button', { name: t('repayments.history') })).toBeNull();
    }
  },
};

export const HistoryAndDetails: Story = {
  name: 'Карточка взноса → детали с «Как оплатить» (точка входа, D-104)',
  loaders: [
    () => {
      const events: CapturedEvent[] = [];
      return { events, restore: setAnalyticsProviders([{ capture: (e) => events.push(e) }]) };
    },
  ],
  play: async ({ canvasElement, loaded }) => {
    const { events, restore } = loaded as { events: CapturedEvent[]; restore: () => void };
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
      // «Как оплатить» — точка входа в WhatsApp с номером платежа (D-104), без реквизитов.
      const pay = await d.findByRole('link', { name: tr('repayments.how_to_pay.cta') });
      await expect(decodeURIComponent(pay.getAttribute('href') ?? '')).toContain('DEAL-1-2');
      await expect(dialog).not.toHaveTextContent(/IBAN|SA\d{20}/);
      // Просроченный: без подсказки с «Написать нам», номера платежа в деталях нет (Кирилл 2026-12-03).
      await expect(d.queryByRole('link', { name: tr('home.manager.cta') })).toBeNull();
      await expect(d.queryByText(tr('repayments.details.reference'))).toBeNull();
      await expect(d.getByText(tr('repayments.overdue'))).toBeVisible();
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
