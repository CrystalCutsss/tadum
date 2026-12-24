// TD-002: главная активного клиента (D-098…D-105, SC-07). Время фиксировано фикстурой; ждём состояние, не таймаут.
import { text } from 'node:stream/consumers';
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
  const paymentBlock = page.locator('#repayments');
  const [purchaseBox, paymentBox] = await Promise.all([howTo.boundingBox(), paymentBlock.boundingBox()]);
  if (!(await page.evaluate(() => matchMedia('(min-width: 80rem)').matches))) expect(paymentBox!.y).toBeLessThan(purchaseBox!.y);
  // Кнопки в инструкции нет (Кирилл 2026-11-30).
  await expect(howTo.getByRole('link')).toHaveCount(0);
  // Заголовок раздела и собственный заголовок пустого состояния.
  await expect(main.getByRole('heading', { name: tr('en', 'home.payments.empty_title') })).toBeVisible();
  await expect(main.getByText(tr('en', 'home.payments.empty'))).toBeVisible();
  await expect(main.getByRole('heading', { name: tr('en', 'home.payments.title'), exact: true })).toBeVisible();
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
  await expect(page.getByRole('heading', { name: tr('en', 'purchases.title') })).toBeVisible();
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
  await expect(page.getByRole('heading', { name: tr('en', 'limit.temporarily_unavailable') })).toBeVisible();
  const limitCard = page.locator('[data-slot="glass-backdrop"]');
  const overdueNotice = limitCard.getByRole('status').filter({ hasText: tr('en', 'purchases.overdue_notice') });
  await expect(overdueNotice).toBeVisible();
  if ((page.viewportSize()?.width ?? 0) >= 1024) {
    const [noticeBox, limitBox] = await Promise.all([overdueNotice.boundingBox(), limitCard.boundingBox()]);
    expect(noticeBox!.width).toBeLessThan(limitBox!.width / 2);
  }
  // Слайдер убран (Кирилл 2026-11-30): одна карточка — лимит последней заявки (100,000, использовано 45,000).
  await expect(page.getByRole('region', { name: tr('en', 'home.limit.slides') })).toHaveCount(0);
  const main = page.getByRole('main');
  await expect(main).toContainText('55,000');
  // Есть просроченный платёж — «Новой покупки» нет (Кирилл 2026-12-03).
  await expect(main.getByRole('button', { name: tr('en', 'home.purchase.cta') })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: tr('en', 'purchases.title') })).toBeVisible();
  const payments = page.locator('#repayments');
  await expect(payments.getByRole('button', { name: new RegExp(tr('en', 'home.payments.status.overdue')) }).first()).toBeVisible();
  await expect(payments.getByRole('listitem')).toHaveCount(3);
});

test('лимит, отменённый до активации (client_limit_cancelled), — главной нет', async ({ page }) => {
  await asPersona(page, 'client_limit_cancelled');
  await expect(page).toHaveURL(/\/c\/documents/);
  await openSidebar(page, 'en');
  await expect(homeNav(page)).toHaveCount(0);
});

test('наведение на оплату подсвечивает всю строку так же, как в таблице сделок', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Наведение проверяется для указателя мыши');
  await asPersona(page, 'client_repaying');
  const table = page.getByRole('table', { name: tr('en', 'purchases.title') });
  const header = table.getByRole('row').first();
  const row = table.getByRole('row').last();
  const firstCell = row.getByRole('cell').first();
  const background = (el: Element) => getComputedStyle(el).backgroundColor;
  await header.hover();
  await expect(header).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await row.hover();
  await expect.poll(() => firstCell.evaluate(background)).not.toBe('rgba(0, 0, 0, 0)');
  await firstCell.evaluate((el) => Promise.all(el.getAnimations().map((animation) => animation.finished)).then(() => undefined));
  const hoverColor = await firstCell.evaluate(background);
  const iconSelector = '[data-slot="item-media"]';
  const purchaseIconColor = await firstCell.locator(iconSelector).evaluate(background);
  const payment = page.locator('#repayments').getByRole('listitem').first();
  await payment.getByRole('link', { name: tr('en', 'repayments.how_to_pay.cta') }).hover();
  await expect(payment.locator(iconSelector)).toHaveCSS('background-color', purchaseIconColor);
  await expect.poll(() => payment.evaluate((el) => getComputedStyle(el, '::before').backgroundColor)).toBe(hoverColor);
  const hoverRadius = await payment.evaluate((el) => getComputedStyle(el, '::before').borderStartStartRadius);
  await expect(firstCell).toHaveCSS('border-start-start-radius', hoverRadius);
  await expect(row.getByRole('cell').last()).toHaveCSS('border-end-end-radius', hoverRadius);
  const insets = await row.evaluate((el) => {
    const frame = el.closest('[data-slot="card"]')!.getBoundingClientRect();
    const highlight = el.getBoundingClientRect();
    return [highlight.left - frame.left, frame.right - highlight.right, frame.bottom - highlight.bottom];
  });
  expect(Math.max(...insets) - Math.min(...insets)).toBeLessThan(1);
});

test('после закрытия деталей платежа подложка иконки возвращает исходный цвет', async ({ page, isMobile }) => {
  await asPersona(page, 'client_first_purchase');
  const payment = page.locator('#repayments').getByRole('listitem').first();
  const icon = payment.locator('[data-slot="item-media"]');
  const initialColor = await icon.evaluate((el) => getComputedStyle(el).backgroundColor);
  const trigger = payment.getByRole('button');
  const close = page.getByRole('dialog').getByRole('button', { name: tr('en', 'common.close') });
  if (isMobile) {
    await trigger.tap();
    await close.tap();
  } else {
    await trigger.click();
    await close.click();
    await page.mouse.move(0, 0);
  }
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(icon).toHaveCSS('background-color', initialColor);
});

test('@smoke D-102/D-104: платежи — срок прошёл выделен; карточка открывает детали с «Как оплатить»', async ({ page }) => {
  await asPersona(page, 'client_first_purchase');
  const block = page.locator('#repayments');
  await expect(block.getByRole('heading', { name: tr('en', 'home.payments.title') })).toBeVisible();
  // Просроченный взнос — выделенная карточка с меткой и «Как оплатить» (Кирилл 2026-12-03); всего три, без оплаченного.
  await expect(block.getByRole('button', { name: new RegExp(tr('en', 'home.payments.status.overdue')) }).first()).toBeVisible();
  await expect(block.getByRole('link', { name: tr('en', 'repayments.how_to_pay.cta') })).toHaveCount(2);
  await expect(block.getByRole('link', { name: tr('en', 'repayments.how_to_pay.cta') }).first()).toHaveAttribute('href', /wa\.me/);
  await expect(block.getByRole('link', { name: tr('en', 'home.manager.cta') })).toHaveCount(0);
  await expect(block.getByRole('listitem')).toHaveCount(3);
  // Кнопки «История платежей» на главной нет (Кирилл 2026-11-30); детали открываются нажатием на карточку взноса.
  await expect(block.getByRole('button', { name: tr('en', 'repayments.history') })).toHaveCount(0);
  await block.getByRole('button', { name: /10,000/ }).first().click();
  const details = page.getByRole('dialog', { name: tr('en', 'repayments.details.title') });
  const notice = details.getByText(tr('en', 'repayments.overdue'), { exact: true });
  await expect(notice.locator('[data-slot="pulse-dot"][data-tone="destructive"]')).toBeVisible();
  const pay = details.getByRole('link', { name: tr('en', 'repayments.how_to_pay.cta') });
  const message = new URL((await pay.getAttribute('href'))!).searchParams.get('text');
  expect(message).toBe(tr('en', 'support.prefill.repayment_pay', { date: '30 October 2026', company: 'Marjan Cosmetics' }));
});

test('номер сделки занимает отдельную колонку, дата и статус сохраняют свои позиции', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await asPersona(page, 'client_on_schedule');
  const table = page.getByRole('table', { name: tr('en', 'purchases.title') });
  const keys = ['purchases.amount', 'purchases.number', 'purchases.date', 'purchases.status'];
  await expect(table.getByRole('columnheader')).toHaveText(keys.map((key) => tr('en', key)));
  const cells = table.getByRole('row').filter({ hasText: 'DEAL-COS-PO' }).getByRole('cell');
  await expect(cells.nth(1)).toHaveText('DEAL-COS-PO', { useInnerText: true });
  await expect(cells.nth(2)).toHaveText('3 November 2026', { useInnerText: true });
  const bounds = await table.boundingBox();
  // В исходной таблице первая колонка занимала 30%, оставшиеся три делили 70% поровну.
  const width = bounds!.width * 0.7 / 3;
  for (const [index, key] of keys.slice(1).entries()) {
    const header = await table.getByRole('columnheader', { name: tr('en', key) }).boundingBox();
    expect(Math.abs(bounds!.x + bounds!.width - header!.x - (3 - index) * width)).toBeLessThan(1);
  }
});

test('в узкой таблице сумма сделки с валютой помещается в одну строку', async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 1024 });
  await asPersona(page, 'client_on_schedule');
  const table = page.getByRole('table', { name: tr('en', 'purchases.title') });
  const amount = table.getByRole('heading', { level: 3 }).getByText('SAR 30,000', { exact: true });
  await expect(amount).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  const fits = await amount.evaluate((el) => {
    const text = el.getBoundingClientRect();
    const cell = el.closest('td')!.getBoundingClientRect();
    return text.height <= parseFloat(getComputedStyle(el).lineHeight) && text.left >= cell.left && text.right <= cell.right;
  });
  expect(fits).toBe(true);
});

test('Purchase Order сохраняется, документы открываются в новой вкладке', async ({ page, isMobile }) => {
  await asPersona(page, 'client_on_schedule');
  const upload = page.getByRole('button', { name: tr('en', 'purchases.upload_po') });
  await expect(upload).toBeVisible();
  await expect(page.getByText(tr('en', 'purchases.stage.waiting_po'), { exact: true })).toHaveCount(0);
  const row = page.getByRole('row').filter({ hasText: 'DEAL-COS-PO' });
  const openPurchase = row.getByRole('button', { name: /DEAL-COS-PO/ });
  await openPurchase.click();
  const panel = page.getByRole('dialog');
  await expect(panel.getByRole('button', { name: tr('en', 'purchases.upload_po') })).toHaveCount(0);
  const quote = panel.getByRole('link', { name: tr('en', 'purchases.tadum_quote'), exact: true });
  await expect(quote).toHaveAttribute('target', '_blank');
  await expect(panel.getByText('3 November 2026', { exact: true })).toBeVisible();
  await expect(panel.getByRole('term')).toHaveText(['purchases.date', 'purchases.amount', 'purchases.status'].map((key) => tr('en', key)));
  const pdf = await quote.evaluate(async (el: HTMLAnchorElement) => (await fetch(el.href)).text());
  expect(pdf).toContain('2026-11-03');
  expect(pdf).not.toContain('deal_cos_po');
  const opened = page.context().waitForEvent('page');
  await quote.click();
  const documentTab = await opened;
  await documentTab.close();
  await expect(panel).toBeVisible();
  await panel.getByRole('button', { name: tr('en', 'common.close') }).click();
  await upload.click();
  const form = page.getByRole('dialog', { name: tr('en', 'purchases.upload_po') });
  const steps = form.getByRole('listitem');
  await expect(steps).toHaveCount(2);
  const label = tr('en', 'purchases.download_order');
  const button = steps.first().getByRole('button', { name: label });
  await expect(form.getByRole('button', { name: label })).toHaveCount(1);
  await expect(form.getByText('DEAL-COS-PO')).toHaveCount(0);
  await expect(button).toHaveText(label);
  await expect(button).toBeEnabled();
  await form.evaluate((el) => Promise.all(el.getAnimations({ subtree: true }).map((animation) => animation.finished)));
  const hint = await steps.first().getByText(tr('en', 'purchases.order_download_hint')).boundingBox();
  expect((await button.boundingBox())!.y).toBeGreaterThanOrEqual(hint!.y + hint!.height);
  const download = page.waitForEvent('download');
  await button.click();
  const file = await download;
  expect(file.suggestedFilename()).toBe('purchase-order-DEAL-COS-PO.pdf');
  const contents = await text(await file.createReadStream());
  expect(contents).toContain('Purchase Order');
  expect(contents).toContain('DEAL-COS-PO');
  expect(contents).toContain('SAR 8000.00');
  const chooser = page.waitForEvent('filechooser');
  await form.getByRole('button', { name: tr('en', 'documents.row.upload'), exact: true }).click();
  if (isMobile) {
    const picker = page.getByRole('dialog', { name: tr('en', 'purchases.signed_order') });
    await picker.getByRole('button', { name: tr('en', 'source_picker.files') }).click();
  }
  await (await chooser).setFiles({ name: 'order.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4 signed order') });
  await expect(form.getByText('order.pdf')).toBeVisible();
  await form.getByRole('button', { name: tr('en', 'purchases.upload_po') }).click();
  await expect(form).toBeHidden();
  await expect(row.getByText(tr('en', 'purchases.stage.preparing_delivery'))).toBeVisible();
  await expect(openPurchase).toBeFocused();
  await openPurchase.click();
  await expect(panel.getByText(tr('en', 'purchases.stage.preparing_delivery'))).toBeVisible();
  const order = panel.getByRole('link', { name: tr('en', 'purchases.po'), exact: true });
  await expect(order).toHaveAttribute('target', '_blank');
  const url = await order.getAttribute('href');
  expect(await page.evaluate(async (href) => (await fetch(href!)).text(), url)).toBe('%PDF-1.4 signed order');
});

test('Upload order на коротком экране сохраняет фокус в видимой области', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 480 });
  await asPersona(page, 'client_on_schedule', 'ar');
  const name = tr('ar', 'purchases.upload_po');
  await page.getByRole('button', { name }).click();
  const dialog = page.getByRole('dialog', { name });
  await expect(dialog.getByRole('heading', { name })).toBeFocused();
  const download = dialog.getByRole('button', { name: tr('ar', 'purchases.download_order') });
  await expect(download).toBeEnabled();
  await dialog.getByRole('group').getByRole('button', { name: tr('ar', 'documents.row.upload') }).focus();
  await dialog.getByRole('button', { name: tr('ar', 'common.close') }).press('Tab');
  await expect(download).toBeFocused();
  await expect(download).toBeInViewport({ ratio: 1 });
  const field = dialog.getByRole('group', { name: tr('ar', 'purchases.signed_order') });
  await field.getByRole('button', { name: tr('ar', 'documents.row.upload') }).click();
  const picker = page.getByRole('dialog', { name: tr('ar', 'purchases.signed_order') });
  await expect(picker.getByRole('button', { name: tr('ar', 'source_picker.camera') })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(picker).toBeHidden();
  await expect(field).toBeFocused();
});

test('@smoke Upload order проверяет поле до отправки и сбрасывает форму при закрытии', async ({ page }) => {
  await asPersona(page, 'client_on_schedule');
  const name = tr('en', 'purchases.upload_po');
  const trigger = page.getByRole('row').getByRole('button', { name });
  await trigger.click();
  const dialog = page.getByRole('dialog', { name });
  const submit = dialog.getByRole('button', { name });
  const field = dialog.getByRole('group', { name: tr('en', 'purchases.signed_order') });
  await expect(dialog.locator('button[data-variant=default]')).toHaveCount(1);
  await expect(submit).toHaveAttribute('data-variant', 'default');
  await expect(field.getByRole('alert')).toHaveCount(0);
  await submit.click();
  await expect(field).toBeFocused();
  await expect(field).toHaveAccessibleDescription(tr('en', 'purchases.signed_order_required'));
  const input = dialog.locator('input[type=file]').first();
  await input.setInputFiles({ name: 'order.txt', mimeType: 'text/plain', buffer: Buffer.from('unsupported') });
  await expect(field.getByRole('alert')).toHaveText(tr('en', 'upload.error.unsupported_type'));
  await input.setInputFiles({ name: 'empty.pdf', mimeType: 'application/pdf', buffer: Buffer.alloc(0) });
  await submit.click();
  await expect(field.getByRole('alert')).toHaveText(tr('en', 'purchases.signed_order_empty'));
  await input.setInputFiles({ name: 'order.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4 signed order') });
  await expect(field.getByRole('alert')).toHaveCount(0);
  await expect(field.getByText('order.pdf')).toBeVisible();
  await dialog.getByRole('button', { name: tr('en', 'common.close') }).click();
  await expect(trigger).toBeFocused();
  await trigger.click();
  await expect(field).toBeVisible();
  await expect(field.getByText('order.pdf')).toHaveCount(0);
  await expect(field.getByRole('alert')).toHaveCount(0);
});

test('первое и повторное открытие списка платежей сохраняют скругления и фокус на заголовке', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Боковая панель используется на десктопе');
  await asPersona(page, 'client_repaying');
  const trigger = page.getByRole('button', { name: tr('en', 'purchases.view_all') });
  const panel = page.getByRole('dialog');
  let firstRadius: string | undefined;
  for (const input of ['pointer', 'keyboard']) {
    if (input === 'pointer') await trigger.click();
    else await trigger.press('Enter');
    await expect(panel.getByRole('heading', { name: tr('en', 'purchases.all_payments') })).toBeFocused();
    const radius = await panel.evaluate((el) => getComputedStyle(el, '::before').borderTopLeftRadius);
    expect(parseFloat(radius)).toBeGreaterThan(0);
    if (firstRadius) expect(radius).toBe(firstRadius);
    firstRadius = radius;
    await page.keyboard.press('Escape');
    await expect(panel).toBeHidden();
    await expect(trigger).toBeFocused();
  }
});

test('Все платежи → детали взноса → сделка с инвойсом и полным графиком', async ({ page, isMobile }) => {
  await asPersona(page, 'client_repaying');
  const purchases = page.getByRole('table', { name: tr('en', 'purchases.title') });
  const row = purchases.getByRole('row').filter({ hasText: '60,000' });
  const cells = row.getByRole('cell');
  const title = row.getByRole('heading', { level: 3 });
  await expect(cells).toHaveCount(4);
  await expect(cells.nth(1)).toContainText('DEAL-CRP-1');
  await expect(purchases).not.toContainText('Al Noor Trading');
  if (isMobile) {
    await expect(cells.nth(2)).toContainText('SAR 60,000');
  } else {
    await expect(title).toContainText('SAR 60,000');
    await expect(title.getByRole('button')).toHaveAccessibleName(/DEAL-CRP-1/);
  }
  const purchaseDate = '27 July 2026';
  await expect((isMobile ? title : cells.nth(2)).getByText(purchaseDate, { exact: true })).toBeVisible();
  await page.getByRole('button', { name: tr('en', 'purchases.view_all') }).click();
  const panel = page.getByRole('dialog');
  if (isMobile) {
    await expect.poll(() => panel.evaluate((element) => {
      const rect = element.getBoundingClientRect();
      const surface = getComputedStyle(element, '::before');
      return rect.width === window.innerWidth && rect.height === window.innerHeight
        && Math.abs(rect.x) < 1 && Math.abs(rect.y) < 1
        && [surface.top, surface.bottom, surface.left, surface.right].every((inset) => parseFloat(inset) === 0);
    })).toBe(true);
  }
  const initialPanel = await panel.elementHandle();
  await panel.getByRole('listitem').first().getByRole('button').click();
  await expect(panel.getByText(tr('en', 'repayments.overdue'), { exact: true })).toBeVisible();
  await expect(panel).not.toContainText('Al Noor Trading');
  await expect(panel.locator('dt')).toHaveText([tr('en', 'repayments.details.due_date'), tr('en', 'purchases.payment_deal')]);
  await panel.getByRole('button', { name: '27 Jul', exact: true }).click();
  await expect(panel.getByRole('heading', { name: tr('en', 'purchases.details') })).toBeVisible();
  const heading = panel.getByRole('heading', { name: tr('en', 'purchases.details') });
  const positions = await Promise.all([
    heading,
    panel.getByRole('button', { name: tr('en', 'common.back') }),
    panel.getByRole('button', { name: tr('en', 'common.close') }),
  ].map((control) => control.evaluate((element) => {
    const rect = element.getBoundingClientRect();
    return rect.y + rect.height / 2;
  })));
  expect(Math.max(...positions) - Math.min(...positions)).toBeLessThan(1);
  await expect(panel.getByRole('link', { name: tr('en', 'purchases.invoice') })).toBeVisible();
  await expect(panel.getByText(purchaseDate, { exact: true })).toBeVisible();
  await expect(panel).not.toContainText('Al Noor Trading');
  await expect(panel).not.toContainText(/DEAL-CRP/i);
  await expect(panel.getByRole('listitem')).toHaveCount(3);
  // Длина даты и статуса меняется, но суммы графика выровнены в одной колонке.
  const amounts = panel.getByRole('listitem').getByText('SAR 20,000', { exact: true });
  await expect(amounts).toHaveCount(3);
  const starts = await amounts.evaluateAll((elements) => elements.map((element) => {
    const range = document.createRange();
    range.selectNodeContents(element);
    return range.getBoundingClientRect().x;
  }));
  expect(Math.max(...starts) - Math.min(...starts)).toBeLessThan(1);
  expect(await initialPanel.evaluate((element) => element.isConnected)).toBe(true);
  await panel.getByRole('button', { name: tr('en', 'common.back') }).click();
  await expect(panel.getByRole('heading', { name: tr('en', 'repayments.details.title') })).toBeVisible();
  await panel.getByRole('button', { name: tr('en', 'common.back') }).click();
  await expect(panel.getByRole('listitem')).toHaveCount(6);
});

test('архив и подробности архивной сделки используют одну панель', async ({ page, isMobile }) => {
  await asPersona(page, 'client_on_schedule');
  await page.getByRole('button', { name: tr('en', 'purchases.inactive') }).click();
  const panel = page.getByRole('dialog');
  const archive = await panel.elementHandle();
  await expect(panel.getByRole('button', { name: tr('en', 'home.purchase.cta') })).toHaveCount(0);
  await expect(panel.getByText(tr('en', 'purchases.stage.cancelled'), { exact: true })).toBeVisible();
  if (isMobile) {
    const lastCard = panel.getByRole('row').last();
    const paymentsFrame = page.locator('#repayments [data-slot="card"]');
    const radius = await paymentsFrame.evaluate((el) => getComputedStyle(el).borderRadius);
    await expect(lastCard).toHaveCSS('border-radius', radius);
    await expect(lastCard).toHaveCSS('border-bottom-width', '1px');
    const numberCell = panel.getByRole('cell').filter({ hasText: tr('en', 'purchases.number') });
    await expect(numberCell).toContainText('DEAL-COS-CANCELLED');
    await expect(panel.getByRole('heading', { level: 3 }).getByText('28 October 2026', { exact: true })).toBeVisible();
  } else {
    await expect(panel.getByRole('cell').nth(1)).toHaveText('DEAL-COS-CANCELLED', { useInnerText: true });
    await expect(panel.getByRole('cell').nth(2)).toHaveText('28 October 2026', { useInnerText: true });
  }
  await expect(panel.getByRole('table')).not.toContainText('Riyadh Packaging Co.');
  await panel.getByRole('button', { name: isMobile ? /28 October 2026.*DEAL-COS-CANCELLED/ : /SAR\s4,000.*DEAL-COS-CANCELLED/ }).click();
  await expect(panel.getByRole('heading', { name: tr('en', 'purchases.details') })).toBeVisible();
  await expect(panel.getByText('28 October 2026', { exact: true })).toBeVisible();
  await expect(panel.getByRole('term')).toHaveText(['purchases.date', 'purchases.amount', 'purchases.status'].map((key) => tr('en', key)));
  expect(await archive.evaluate((element) => element.isConnected)).toBe(true);
  await panel.getByRole('button', { name: tr('en', 'common.back') }).click();
  await expect(panel.getByRole('heading', { name: tr('en', 'purchases.inactive') })).toBeVisible();
});

test('превью сделки без графика — список сделок и пустой блок платежей', async ({ page }) => {
  await asPersona(page, 'client_purchase_pending');
  await expect(page.getByRole('heading', { name: tr('en', 'purchases.title') })).toBeVisible();
  await expect(page.getByRole('heading', { name: tr('en', 'home.payments.empty_title') })).toBeVisible();
  await expect(page.getByRole('heading', { name: tr('en', 'home.how_to_buy.title') })).toHaveCount(0);
});
