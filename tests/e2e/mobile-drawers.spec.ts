import type { Page } from '@playwright/test';

import { asPersona, expect, test, tr, type Lang } from './fixtures';

// Сравниваем видимый край глифа с краем текста в том же кадре анимации.
async function checkHeader(page: Page, lang: Lang, withBack = false) {
  const panel = page.getByRole('dialog').last();
  const close = panel.getByRole('button', { name: tr(lang, 'common.close'), exact: true });
  await expect(close).toHaveCount(1);
  for (const back of withBack ? [false, true] : [false]) {
    const control = back ? panel.getByRole('button', { name: tr(lang, 'common.back'), exact: true }) : close;
    await expect(control).toBeInViewport({ ratio: 1 });
    const { gap, offset, top, size } = await control.evaluate((element, fromLeft) => {
      const dialog = element.closest('[role="dialog"]')!;
      const title = document.getElementById(dialog.getAttribute('aria-labelledby')!)!.getBoundingClientRect();
      const frame = dialog.getBoundingClientRect();
      const button = element.getBoundingClientRect();
      const glyph = element.querySelector('svg path')!.getBoundingClientRect();
      const inset = fromLeft ? glyph.left - frame.left : frame.right - glyph.right;
      // У нижней шторки над заголовком есть ручка с отступами.
      const handle = dialog.getAttribute('data-vaul-drawer-direction') === 'bottom' ? 22 : 0;
      return {
        gap: Math.abs(inset - 32),
        offset: Math.abs(button.y + button.height / 2 - title.y - title.height / 2),
        top: button.y - frame.y - handle,
        size: [button.width, button.height],
      };
    }, back === (lang === 'en'));
    expect(gap).toBeLessThan(1);
    expect(offset).toBeLessThan(1);
    expect(top).toBeCloseTo(28, 0);
    for (const dimension of size) expect(dimension).toBeCloseTo(32);
  }
  return close;
}

test.use({ viewport: { width: 404, height: 933 } });

for (const lang of ['en', 'ar'] as const) {
  test(`мобильные шторки — платёж, список платежей и сделка · ${lang}`, async ({ page }) => {
    for (const persona of ['payment-overdue', 'payment-history', 'purchase-order-details', 'purchase-archive']) {
      await asPersona(page, persona, lang);
      const close = await checkHeader(page, lang);
      await close.click();
      await expect(page.getByRole('dialog')).toHaveCount(0);
    }
  });

  test(`мобильные шторки — стрелка возврата у края текста · ${lang}`, async ({ page }) => {
    for (const persona of ['purchase-inactive', 'payment-linked-purchase']) {
      await asPersona(page, persona, lang);
      await checkHeader(page, lang, true);
      await page.getByRole('dialog').getByRole('button', { name: tr(lang, 'common.back'), exact: true }).click();
      await expect(page.getByRole('heading', { name: tr(lang, 'purchases.details') })).toHaveCount(0);
    }
    await asPersona(page, 'payment-partial', lang);
    await page.locator('#repayments').getByRole('listitem').first().getByRole('button').click();
    await page.getByRole('dialog').getByText(tr(lang, 'purchases.payment_deal'), { exact: true }).locator('..').getByRole('button').click();
    await checkHeader(page, lang, true);
  });

  test(`мобильные шторки — новая покупка и выбор источника файла · ${lang}`, async ({ page }) => {
    await asPersona(page, 'client_active', lang);
    await page.getByRole('button', { name: tr(lang, 'home.purchase.cta') }).click();
    await checkHeader(page, lang);
    await page.getByRole('dialog').getByRole('button', { name: tr(lang, 'documents.row.upload') }).click();
    await expect(page.getByRole('dialog', { name: tr(lang, 'home.purchase.quotation') })).toBeVisible();
    const close = await checkHeader(page, lang);
    await close.click();
    await expect(page.getByRole('dialog', { name: tr(lang, 'home.purchase.title') })).toBeVisible();
  });

  test(`мобильные шторки — заявка, справка по документу и QR-код · ${lang}`, async ({ page }) => {
    const help = tr(lang, 'documents.resources.open_label', { title: tr(lang, 'document.bs.title') });
    for (const [persona, path, button] of [
      ['client_active', '/c/documents', tr(lang, 'application.summary.open')],
      ['client_new', '/c/documents', help],
      ['supplier_partner', '/s/documents', tr(lang, 'supplier.partner.qr_button')],
    ] as const) {
      await asPersona(page, persona, lang, path);
      await page.getByRole('button', { name: button, exact: true }).click();
      const close = await checkHeader(page, lang);
      await close.click();
      await expect(page.getByRole('dialog')).toHaveCount(0);
    }
  });
}
