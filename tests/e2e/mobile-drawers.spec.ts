import type { Page } from '@playwright/test';

import { asPersona, expect, test, tr, type Lang } from './fixtures';

// Во всех шторках крестик стоит на уровне заголовка, с тем же отступом, что в Payment.
async function checkHeader(page: Page, lang: Lang) {
  const panel = page.getByRole('dialog').last();
  const close = panel.getByRole('button', { name: tr(lang, 'common.close'), exact: true });
  await expect(close).toHaveCount(1);
  await expect(close).toBeInViewport({ ratio: 1 });
  // Снимаем все три координаты в одном кадре, пока шторка может двигаться.
  const { gap, offset } = await close.evaluate((element, rtl) => {
    const panel = element.closest('[role="dialog"]')!;
    const title = document.getElementById(panel.getAttribute('aria-labelledby')!)!.getBoundingClientRect();
    const frame = panel.getBoundingClientRect();
    const button = element.getBoundingClientRect();
    const inset = rtl ? button.left - frame.left : frame.right - button.right;
    return {
      gap: Math.abs(inset - button.width),
      offset: Math.abs(button.y + button.height / 2 - title.y - title.height / 2),
    };
  }, lang === 'ar');
  expect(gap).toBeLessThan(1);
  expect(offset).toBeLessThan(1);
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
