// TD-002: главная активного клиента (D-098…D-105, SC-07). Время фиксировано фикстурой; ждём состояние, не таймаут.
import type { Page } from '@playwright/test';

import { asPersona, expect, openSidebar, test, tr } from './fixtures';

const limitHeading = (page: Page) => page.getByRole('heading', { name: tr('en', 'limit.available') });
const homeNav = (page: Page) => page.getByRole('navigation', { name: tr('en', 'nav.main') }).getByRole('link', { name: tr('en', 'nav.home') });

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
  await expect(howTo.locator('xpath=following-sibling::*[1]')).toHaveAttribute('id', 'repayments');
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

test('@smoke форма покупки: валидация квотации, подтверждение создания', async ({ page }) => {
  await asPersona(page, 'client_active');
  const trigger = page.getByRole('button', { name: tr('en', 'home.purchase.cta') });
  await trigger.click();
  const dialog = page.getByRole('dialog', { name: tr('en', 'home.purchase.title') });
  await expect(dialog.getByRole('textbox')).toHaveCount(0);
  await expect(dialog).toHaveAccessibleDescription(
    `${tr('en', 'home.how_to_buy.send.title')}. ${tr('en', 'home.how_to_buy.send.hint')}.`,
  );
  const submit = dialog.getByRole('button', { name: tr('en', 'home.purchase.submit') });
  await submit.click();
  await expect(dialog.getByRole('group', { name: tr('en', 'home.purchase.quotation') })).toBeFocused();
  await expect(dialog.getByText(tr('en', 'home.purchase.quotation_required'))).toBeVisible();
  const input = dialog.locator('input[type=file]').first();
  await input.setInputFiles({ name: 'quote.txt', mimeType: 'text/plain', buffer: Buffer.from('quote') });
  await expect(dialog.getByText(tr('en', 'upload.error.unsupported_type'))).toBeVisible();
  const chooser = page.waitForEvent('filechooser');
  await dialog.getByRole('button', { name: tr('en', 'documents.row.upload') }).click();
  if ((page.viewportSize()?.width ?? 0) < 768) {
    const picker = page.getByRole('dialog', { name: tr('en', 'home.purchase.quotation') });
    await picker.getByRole('button', { name: tr('en', 'source_picker.files') }).click();
  }
  await (await chooser).setFiles({ name: 'quote.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4') });
  await expect(dialog.getByText('quote.pdf')).toBeVisible();
  await submit.click();
  await expect(dialog).toBeHidden();
  await expect(page.getByText(tr('en', 'home.purchase.success'))).toBeVisible();
  await trigger.click();
  await expect(dialog.getByText('quote.pdf')).toHaveCount(0);
});

test('квотация: скачивание, замена и удаление через меню файла', async ({ page, isMobile }) => {
  if (isMobile) await page.setViewportSize({ width: 393, height: 852 });
  await asPersona(page, 'client_active');
  await page.getByRole('button', { name: tr('en', 'home.purchase.cta') }).click();
  const dialog = page.getByRole('dialog', { name: tr('en', 'home.purchase.title') });
  const input = dialog.locator('input[type=file]').first();
  const file = (name: string) => ({ name, mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4') });
  await input.setInputFiles(file('first.pdf'));
  const actions = (name: string) => dialog.getByRole('button', { name: tr('en', 'documents.file.actions', { name }) });
  await actions('first.pdf').click();
  const menu = page.getByRole('menu');
  await expect(menu).toHaveAttribute('data-side', isMobile ? 'top' : 'bottom');
  await expect(menu).toBeInViewport({ ratio: 1 });
  const downloaded = page.waitForEvent('download');
  await page.getByRole('menuitem', { name: tr('en', 'documents.file.download') }).click();
  expect((await downloaded).suggestedFilename()).toBe('first.pdf');
  await actions('first.pdf').click();
  const chosen = page.waitForEvent('filechooser');
  await page.getByRole('menuitem', { name: tr('en', 'documents.file.replace') }).click();
  if ((page.viewportSize()?.width ?? 0) < 768) {
    await page.getByRole('dialog', { name: tr('en', 'home.purchase.quotation') }).getByRole('button', { name: tr('en', 'source_picker.files') }).click();
  }
  await (await chosen).setFiles(file('second.pdf'));
  await expect(actions('first.pdf')).toHaveCount(0);
  await actions('second.pdf').click();
  await page.getByRole('menuitem', { name: tr('en', 'documents.file.delete') }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: tr('en', 'documents.file.delete') }).click();
  await expect(actions('second.pdf')).toHaveCount(0);
  await expect(dialog).toBeVisible();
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
