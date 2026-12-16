import { asPersona, expect, test, tr } from './fixtures';

// Прямые входы проверяем с корня версии: именно его открывает просмотрщик Proto.
test('Proto: смена этапа сделки в одной вкладке и возврат из архива', async ({ page }) => {
  await asPersona(page, 'purchase-delivery');
  await expect(page.getByText(tr('en', 'purchases.stage.delivery'), { exact: true })).toBeVisible();
  await asPersona(page, 'payment-empty');
  await expect(page.getByText(tr('en', 'purchases.stage.quotation'), { exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: tr('en', 'home.payments.empty_title') })).toBeVisible();
  await asPersona(page, 'purchase-inactive');
  const panel = page.getByRole('dialog');
  await expect(panel.getByText(tr('en', 'purchases.stage.cancelled'), { exact: true })).toBeVisible();
  await panel.getByRole('button', { name: tr('en', 'common.back') }).click();
  await expect(panel.getByRole('heading', { name: tr('en', 'purchases.inactive') })).toBeVisible();
});

test('после погашения всех платежей видны инструкция покупки и история платежей', async ({ page }) => {
  await asPersona(page, 'payment-all-paid');
  const instructions = page.getByRole('region', { name: tr('en', 'home.how_to_buy.title') });
  await expect(instructions.getByRole('listitem')).toHaveCount(3);
  const payments = page.getByRole('region', { name: tr('en', 'home.payments.title'), exact: true });
  await expect(payments.getByRole('heading', { name: tr('en', 'purchases.all_paid_title') })).toBeVisible();
  await payments.getByRole('button', { name: tr('en', 'purchases.view_all') }).click();
  await expect(page.getByRole('dialog').getByRole('listitem').first()).toBeVisible();
});

test('Proto: прямая ссылка на сделку из платежа сохраняет путь назад в RTL', async ({ page }) => {
  await asPersona(page, 'payment-linked-purchase', 'ar');
  const panel = page.getByRole('dialog');
  await expect(panel.getByRole('heading', { name: tr('ar', 'purchases.schedule') })).toBeVisible();
  await expect(panel.getByText('27 يوليو 2026', { exact: true })).toBeVisible();
  const back = panel.getByRole('button', { name: tr('ar', 'common.back') });
  await back.click();
  await expect(panel.getByText(tr('ar', 'repayments.overdue'), { exact: true })).toBeVisible();
  await back.click();
  await expect(panel.getByRole('heading', { name: tr('ar', 'purchases.all_payments') })).toBeVisible();
});

test('Proto: два состояния одной персоны открываются независимо в соседних вкладках', async ({ page, context }) => {
  await asPersona(page, 'purchase-quotation');
  const stage = page.getByText(tr('en', 'purchases.stage.quotation'), { exact: true });
  await expect(stage).toBeVisible();
  const second = await context.newPage();
  await asPersona(second, 'purchase-delivery');
  await expect(second.getByText(tr('en', 'purchases.stage.delivery'), { exact: true })).toBeVisible();
  await page.goto('/c/home');
  await expect(stage).toBeVisible();
});

test('Proto: повторная загрузка исправляет один из двух блоков', async ({ page }) => {
  await asPersona(page, 'payment-both-error');
  const purchases = page.getByRole('region', { name: tr('en', 'purchases.title'), exact: true });
  const payments = page.getByRole('region', { name: tr('en', 'home.payments.title'), exact: true });
  await expect(payments.getByRole('alert')).toBeVisible({ timeout: 15_000 });
  await purchases.getByRole('button', { name: tr('en', 'common.retry') }).click();
  await expect(purchases.getByRole('table')).toBeVisible();
  await expect(payments.getByRole('alert')).toBeVisible();
  await payments.getByRole('button', { name: tr('en', 'common.retry') }).click();
  await expect(payments.getByRole('listitem')).toHaveCount(3);
});
