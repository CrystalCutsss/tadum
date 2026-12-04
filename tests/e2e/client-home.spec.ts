// TD-002: главная активного клиента (D-098…D-105, SC-07). Время фиксировано фикстурой; ждём состояние, не таймаут.
import type { Page } from '@playwright/test';

import { asPersona, expect, openSidebar, test, tr } from './fixtures';

const limitHeading = (page: Page) => page.getByRole('heading', { name: tr('en', 'limit.available') });
const homeNav = (page: Page) => page.getByRole('navigation', { name: tr('en', 'nav.main') }).getByRole('link', { name: tr('en', 'nav.home') });

/** Перехват window.open: WhatsApp — внешняя ссылка, в тесте только проверяем адрес. */
async function captureWindowOpen(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as { __opened: string[] };
    w.__opened = [];
    window.open = ((url?: string | URL) => {
      w.__opened.push(String(url));
      return null;
    });
  });
  return () => page.evaluate(() => (window as unknown as { __opened: string[] }).__opened);
}

test('@smoke client_active → / → /c/home: лимит по центру, одна кнопка покупки, «Покупки» и «Платежи», Home первым в меню', async ({ page }) => {
  await asPersona(page, 'client_active');
  await expect(page).toHaveURL(/\/c\/home/);
  await expect(limitHeading(page)).toBeVisible();
  // Заголовок вкладки по экрану (WCAG 2.4.2).
  await expect(page).toHaveTitle(tr('en', 'meta.title', { page: tr('en', 'nav.home') }));
  const main = page.getByRole('main');
  // Платежей нет — лимит доступен полностью, использовано 0 (Кирилл 2026-12-03).
  await expect(main).toContainText('SAR 150,000');
  await expect(main).toContainText('SAR 0');
  await expect(main.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0');
  await expect(main.getByRole('progressbar')).toBeVisible();
  await expect(main.getByRole('button', { name: tr('en', 'home.purchase.cta') })).toHaveCount(1);
  // Один лимит — без слайдера; покупка в работе; платежей ещё нет (D-105).
  await expect(main.getByRole('region', { name: tr('en', 'home.limit.slides') })).toHaveCount(0);
  // Вместо «Покупок» — инструкция «Как оформить покупку»: три шага (A-086).
  const howTo = main.getByRole('heading', { name: tr('en', 'home.how_to_buy.title') }).locator('xpath=ancestor::section[1]');
  await expect(howTo.getByRole('listitem')).toHaveCount(3);
  // Кнопки в инструкции нет (Кирилл 2026-11-30).
  await expect(howTo.getByRole('link')).toHaveCount(0);
  // Платежей нет — пустое состояние: свой заголовок вместо заголовка блока (Кирилл 2026-12-02).
  await expect(main.getByRole('heading', { name: tr('en', 'home.payments.empty_title') })).toBeVisible();
  await expect(main.getByText(tr('en', 'home.payments.empty'))).toBeVisible();
  await expect(main.getByRole('heading', { name: tr('en', 'home.payments.title'), exact: true })).toHaveCount(0);
  await expect(main.getByRole('link', { name: tr('en', 'home.docs_link') })).toHaveCount(0);
  await openSidebar(page, 'en');
  const items = page.getByRole('navigation', { name: tr('en', 'nav.main') }).getByRole('link');
  await expect(items.first()).toHaveText(tr('en', 'nav.home'));
});

test('@smoke форма покупки: кнопка активна, проверка по нажатию, WhatsApp — с компанией, поставщиком и суммой', async ({ page }) => {
  const opened = await captureWindowOpen(page);
  await asPersona(page, 'client_active');
  await page.getByRole('button', { name: tr('en', 'home.purchase.cta') }).click();
  const dialog = page.getByRole('dialog', { name: tr('en', 'home.purchase.title') });
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText(tr('en', 'home.purchase.amount_hint', { amount: 'SAR 150,000' }));
  const amount = dialog.getByRole('textbox', { name: tr('en', 'home.purchase.amount') });
  const supplier = dialog.getByRole('textbox', { name: tr('en', 'home.purchase.supplier') });
  const submit = dialog.getByRole('button', { name: tr('en', 'home.purchase.submit') });

  // Фокус — в форме; Enter в пустой форме показывает обе ошибки и ведёт в поле суммы (WCAG 3.3.1).
  await expect(amount).toBeFocused();
  await amount.press('Enter');
  await expect(dialog.getByText(tr('en', 'home.purchase.amount_error'))).toBeVisible();
  await expect(dialog.getByText(tr('en', 'home.purchase.supplier_error'))).toBeVisible();
  await expect(amount).toBeFocused();
  await amount.fill('200000');
  await expect(dialog.getByText(tr('en', 'home.purchase.amount_over', { amount: 'SAR 150,000' }))).toBeVisible();
  await expect(submit).toBeEnabled();
  await supplier.fill('A');
  await supplier.blur();
  await expect(dialog.getByText(tr('en', 'home.purchase.supplier_short'))).toBeVisible();
  await amount.fill('0');
  await expect(dialog.getByText(tr('en', 'home.purchase.amount_invalid'))).toBeVisible();

  await amount.fill('25000');
  await supplier.fill('Al Noor Trading');
  await submit.click();
  await expect(dialog).toBeHidden();
  // Фокус возвращается на «Новая покупка».
  await expect(page.getByRole('button', { name: tr('en', 'home.purchase.cta') })).toBeFocused();
  const urls = await opened();
  expect(urls).toHaveLength(1);
  const url = new URL(urls[0]!);
  expect(url.origin + url.pathname).toBe('https://wa.me/966579768881');
  expect(url.searchParams.get('text')).toBe(
    tr('en', 'support.prefill.purchase_request', { company: 'Ufuq Office Furniture', supplier: 'Al Noor Trading', amount: 'SAR 25,000' }),
  );
});

test('@smoke D-105, A-084: два лимита — показан лимит текущей заявки, платежи общие, инструкция покупки', async ({ page }) => {
  await asPersona(page, 'client_repaying');
  await expect(limitHeading(page)).toBeVisible();
  // Слайдер убран (Кирилл 2026-11-30): одна карточка — лимит последней заявки (100,000, использовано 45,000).
  await expect(page.getByRole('region', { name: tr('en', 'home.limit.slides') })).toHaveCount(0);
  const main = page.getByRole('main');
  await expect(main).toContainText('55,000');
  // Есть просроченный платёж — «Новой покупки» нет (Кирилл 2026-12-03).
  await expect(main.getByRole('button', { name: tr('en', 'home.purchase.cta') })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: tr('en', 'home.how_to_buy.title') })).toBeVisible();
  const payments = page.locator('#repayments');
  await expect(payments.getByText(tr('en', 'home.payments.status.overdue')).first()).toBeVisible();
  await expect(payments.getByRole('listitem')).toHaveCount(3);
});

test('лимит, отменённый до активации (client_limit_cancelled), — главной нет', async ({ page }) => {
  await asPersona(page, 'client_limit_cancelled');
  await expect(page).toHaveURL(/\/c\/documents/);
  await openSidebar(page, 'en');
  await expect(homeNav(page)).toHaveCount(0);
});

test('@smoke D-102/D-104: платежи — срок прошёл выделен; карточка открывает детали с «Как оплатить»', async ({ page }) => {
  await asPersona(page, 'client_first_purchase');
  const block = page.locator('#repayments');
  await expect(block.getByRole('heading', { name: tr('en', 'home.payments.title') })).toBeVisible();
  // Просроченный взнос — выделенная карточка с меткой и «Как оплатить» (Кирилл 2026-12-03); всего три, без оплаченного.
  await expect(block.getByText(tr('en', 'home.payments.status.overdue')).first()).toBeVisible();
  await expect(block.getByRole('link', { name: tr('en', 'repayments.how_to_pay.cta') })).toHaveAttribute('href', /wa\.me/);
  await expect(block.getByRole('link', { name: tr('en', 'home.manager.cta') })).toHaveCount(0);
  await expect(block.getByRole('listitem')).toHaveCount(3);
  // Кнопки «История платежей» на главной нет (Кирилл 2026-11-30); детали открываются нажатием на карточку взноса.
  await expect(block.getByRole('button', { name: tr('en', 'repayments.history') })).toHaveCount(0);
  await block.getByRole('button', { name: /10,000/ }).first().click();
  const details = page.getByRole('dialog', { name: tr('en', 'repayments.details.title') });
  // «Как оплатить» — только точка входа в WhatsApp с номером платежа (D-104).
  await expect(details.getByRole('link', { name: tr('en', 'repayments.how_to_pay.cta') })).toHaveAttribute('href', /wa\.me\/.*DEAL-CFP-1-2/);
});
