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

for (const lang of ['en', 'ar'] as const) {
  test(`за три дня до срока — частичные платежи на главной и в полном списке (${lang})`, async ({ page }) => {
    await asPersona(page, 'payment-due-soon', lang);
    const payments = page.locator('#repayments');
    await expect(payments.getByRole('listitem').first()).toContainText('6,000');
    await expect(payments.getByRole('status')).toHaveCount(0);
    const panel = page.getByRole('dialog');
    for (const list of [payments, panel]) {
      if (list === panel) await payments.getByRole('button', { name: tr(lang, 'purchases.view_all') }).click();
      const icons = list.locator('[data-slot="item-media"]');
      await expect(icons.nth(0)).toContainClass('text-destructive bg-destructive/10');
      await expect(icons.nth(1)).toContainClass('text-status-rejected bg-status-rejected-muted');
      await expect(icons.nth(2)).toContainClass('text-status-received bg-status-received-muted');
    }
    await panel.getByRole('button', { name: /5,500/ }).click();
    await expect(panel.getByRole('table', { name: tr(lang, 'repayments.details.transactions') })).toBeVisible();
    await expect(panel.getByText(tr(lang, 'repayments.overdue'), { exact: true })).toHaveCount(0);
  });

  test(`у предстоящего, просроченного и погашенного платежа только дата и сделка · ${lang}`, async ({ page }) => {
    for (const persona of ['payment-upcoming', 'payment-overdue', 'payment-paid']) {
      await asPersona(page, persona, lang);
      const panel = page.getByRole('dialog', { name: tr(lang, 'repayments.details.title') });
      await expect(panel.locator('dt')).toHaveText([tr(lang, 'repayments.details.due_date'), tr(lang, 'purchases.payment_deal')]);
      await expect(panel).not.toContainText(/Al Noor Trading|Riyadh Packaging Co/);
      await expect(panel.getByRole('table')).toHaveCount(0);
    }
  });

  test(`частичная оплата — сумма просрочек и внесения каждого платежа (${lang})`, async ({ page }) => {
    await asPersona(page, 'payment-partial', lang);
    const payments = page.locator('#repayments');
    const rows = payments.getByRole('listitem');
    await expect(rows).toHaveCount(4);
    await expect(payments.getByRole('status')).toContainText('21,000');
    await expect(payments.getByRole('link', { name: tr(lang, 'repayments.how_to_pay.cta') })).toHaveCount(4);
    const panel = page.getByRole('dialog');
    const history = panel.getByRole('table', { name: tr(lang, 'repayments.details.transactions') });
    const balances = ['6,000', '5,500', '5,000', '4,500'];
    const credits = ['1,000', '1,500', '2,000', '2,500'];
    for (const [index, balance] of balances.entries()) {
      const row = rows.nth(index);
      await expect(row).toContainText(balance);
      await row.getByRole('button').click();
      await expect(panel).toContainText(balance);
      const original = tr(lang, 'repayments.details.original_amount');
      await expect(panel.getByText(original, { exact: true })).toHaveCount(1);
      await expect(panel.locator('dt')).toHaveText([tr(lang, 'repayments.details.due_date'), original, tr(lang, 'purchases.payment_deal')]);
      await expect(panel.locator('dd').nth(1)).toContainText('7,500');
      await expect(panel).not.toContainText(/Riyadh Packaging Co|Left to pay|المتبقي للسداد/);
      await expect(history.getByRole('row')).toHaveCount(3);
      await expect(history).not.toContainText('7,500');
      const transactions = history.locator('tbody').getByRole('row');
      await expect(transactions).toHaveCount(2);
      await expect(transactions.first().getByText(credits[index]!, { exact: true })).toBeVisible();
      await expect(transactions.last().getByText('500', { exact: true })).toBeVisible();
      if (index === 0) {
        // Отступ от реквизитов до первой таблицы одинаков у платежа и связанной сделки.
        const sectionGap = () => panel.locator('dl + section').first().evaluate((section) =>
          section.getBoundingClientRect().top - section.previousElementSibling!.getBoundingClientRect().bottom,
        );
        const paymentGap = await sectionGap();
        await panel.getByText(tr(lang, 'purchases.payment_deal'), { exact: true }).locator('..').getByRole('button').click();
        await expect(panel.getByRole('heading', { name: tr(lang, 'purchases.schedule') })).toBeVisible();
        await expect(panel.getByRole('listitem')).toContainText(balances);
        expect(paymentGap).toBeCloseTo(await sectionGap(), 0);
        await panel.getByRole('button', { name: tr(lang, 'common.back') }).click();
        await expect(history).toBeVisible();
      }
      await panel.getByRole('button', { name: tr(lang, 'common.close'), exact: true }).first().click();
      await expect(panel).toBeHidden();
    }
  });
}
