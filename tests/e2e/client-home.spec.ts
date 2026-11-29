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
  await expect(main).toContainText('107,500');
  await expect(main).toContainText('SAR 150,000');
  await expect(main).toContainText('SAR 42,500');
  await expect(main.getByRole('progressbar')).toBeVisible();
  await expect(main.getByRole('button', { name: tr('en', 'home.purchase.cta') })).toHaveCount(1);
  // Один лимит — без слайдера; покупка в работе; платежей ещё нет (D-105).
  await expect(main.getByRole('region', { name: tr('en', 'home.limit.slides') })).toHaveCount(0);
  await expect(main.getByRole('heading', { name: tr('en', 'home.purchases.title') })).toBeVisible();
  const purchases = main.getByRole('heading', { name: tr('en', 'home.purchases.title') }).locator('xpath=ancestor::section[1]');
  await expect(purchases.getByRole('listitem')).toHaveText([new RegExp(tr('en', 'home.purchases.stage.approved'))]);
  await expect(main.getByText(tr('en', 'home.payments.empty'))).toBeVisible();
  await expect(main.getByRole('link', { name: tr('en', 'home.docs_link') })).toHaveCount(0);
  await openSidebar(page, 'en');
  const items = page.getByRole('navigation', { name: tr('en', 'nav.main') }).getByRole('link');
  await expect(items.first()).toHaveText(tr('en', 'nav.home'));
});

test('@smoke форма покупки: ошибки блокируют отправку, WhatsApp — с компанией, поставщиком и суммой', async ({ page }) => {
  const opened = await captureWindowOpen(page);
  await asPersona(page, 'client_active');
  await page.getByRole('button', { name: tr('en', 'home.purchase.cta') }).click();
  const dialog = page.getByRole('dialog', { name: tr('en', 'home.purchase.title') });
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText(tr('en', 'home.purchase.amount_hint', { amount: 'SAR 107,500' }));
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
  await expect(dialog.getByText(tr('en', 'home.purchase.amount_over', { amount: 'SAR 107,500' }))).toBeVisible();
  await expect(submit).toHaveAttribute('aria-disabled', 'true');
  await supplier.fill('A');
  await supplier.blur();
  await expect(dialog.getByText(tr('en', 'home.purchase.supplier_short'))).toBeVisible();
  await amount.fill('0');
  await expect(dialog.getByText(tr('en', 'home.purchase.amount_invalid'))).toBeVisible();

  await amount.fill('25000');
  await supplier.fill('Al Noor Trading');
  await expect(submit).toHaveAttribute('aria-disabled', 'false');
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

test('@smoke D-105: два лимита — слайдер на текущем, покупки меняются при листании, платежи общие', async ({ page }) => {
  await asPersona(page, 'client_repaying');
  const slider = page.getByRole('region', { name: tr('en', 'home.limit.slides') });
  await expect(slider).toBeVisible();
  const dot = (n: number) => page.getByRole('button', { name: tr('en', 'home.limit.position', { position: n, total: 2 }) }).last();
  await expect(dot(2)).toHaveAttribute('aria-current', 'true');
  const purchases = page.getByRole('heading', { name: tr('en', 'home.purchases.title') }).locator('xpath=ancestor::section[1]');
  await expect(purchases.getByRole('listitem')).toHaveCount(2);
  const payments = page.locator('#repayments');
  await expect(payments.getByText(tr('en', 'repayments.overdue')).first()).toBeVisible();
  await expect(payments.getByRole('listitem')).toHaveCount(3);
  await dot(1).click();
  await expect(dot(1)).toHaveAttribute('aria-current', 'true');
  // Первый лимит: одна покупка, платежи те же.
  await expect(purchases.getByRole('listitem')).toHaveCount(1);
  await expect(purchases).toContainText('Al Noor Trading');
  await expect(payments.getByRole('listitem')).toHaveCount(3);
});

test('лимит, отменённый до активации (client_limit_cancelled), — главной нет', async ({ page }) => {
  await asPersona(page, 'client_limit_cancelled');
  await expect(page).toHaveURL(/\/c\/documents/);
  await openSidebar(page, 'en');
  await expect(homeNav(page)).toHaveCount(0);
});

test('@smoke D-102/D-104: платежи — срок прошёл выделен; история в панели; детали с «Как оплатить»', async ({ page }) => {
  await asPersona(page, 'client_first_purchase');
  const block = page.locator('#repayments');
  await expect(block.getByRole('heading', { name: tr('en', 'home.payments.title') })).toBeVisible();
  // Просроченный взнос — выделенная карточка с меткой и «Написать нам»; всего три, без оплаченного.
  await expect(block.getByText(tr('en', 'repayments.overdue')).first()).toBeVisible();
  await expect(block.getByRole('link', { name: tr('en', 'home.manager.cta') })).toHaveAttribute('href', /wa\.me/);
  await expect(block.getByRole('listitem')).toHaveCount(3);
  await block.getByRole('button', { name: tr('en', 'repayments.history') }).click();
  const panel = page.getByRole('dialog', { name: tr('en', 'repayments.history') });
  await expect(panel).toBeVisible();
  await expect(panel.getByRole('heading', { name: tr('en', 'repayments.groups.paid') })).toBeVisible();
  await expect(panel.getByRole('button', { name: /10,000/ })).toHaveCount(4);
  await panel.getByRole('button', { name: /10,000/ }).first().click();
  const details = page.getByRole('dialog', { name: tr('en', 'repayments.details.title') });
  // «Как оплатить» — только точка входа в WhatsApp с номером платежа (D-104).
  await expect(details.getByRole('link', { name: tr('en', 'repayments.how_to_pay.cta') })).toHaveAttribute('href', /wa\.me\/.*DEAL-CFP-1-2/);
  await details.getByRole('button', { name: tr('en', 'repayments.details.back') }).click();
  await expect(page.getByRole('dialog', { name: tr('en', 'repayments.history') })).toBeVisible();
});
