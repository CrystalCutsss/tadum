// Экраны v1 для axe и скриншотов: как открыть каждый в нужном языке.
import type { Page } from '@playwright/test';

import { asPersona, expect, tr, type Lang } from './fixtures';

export interface Screen {
  id: string;
  open: (page: Page, lang: Lang) => Promise<void>;
}

const persona = (id: string, persona: string, path: string, ready: (page: Page, lang: Lang) => Promise<void>): Screen => ({
  id,
  open: async (page, lang) => {
    await asPersona(page, persona, lang, path);
    await ready(page, lang);
    // Данные загружены: скелетонов (aria-busy) не осталось.
    await expect(page.locator('main [aria-busy="true"]')).toHaveCount(0);
  },
});

const heading = (key: string) => async (page: Page, lang: Lang) => {
  await expect(page.getByRole('heading', { name: tr(lang, key) }).first()).toBeVisible();
};

export const SCREENS: readonly Screen[] = [
  {
    id: 'auth.phone',
    open: async (page, lang) => {
      await page.goto(`/login?lang=${lang}`);
      await heading('auth.phone.title')(page, lang);
    },
  },
  {
    id: 'auth.otp',
    open: async (page, lang) => {
      await page.goto(`/login?lang=${lang}`);
      await page.getByRole('main').getByRole('textbox').fill('500000001');
      await page.getByRole('button', { name: tr(lang, 'auth.phone.submit') }).click();
      await heading('auth.otp.title')(page, lang);
    },
  },
  {
    id: 'auth.not_found',
    open: async (page, lang) => {
      await page.goto(`/not-found?lang=${lang}`);
      await heading('auth.not_found.title')(page, lang);
    },
  },
  {
    id: 'auth.expired',
    open: async (page, lang) => {
      await page.goto(`/session-expired?lang=${lang}`);
      await heading('auth.expired.title')(page, lang);
    },
  },
  {
    id: 'system.404',
    open: async (page, lang) => {
      await page.goto(`/nowhere?lang=${lang}`);
      await heading('notfound.title')(page, lang);
    },
  },
  // /c/home — главная активного клиента (D-098, TD-002); клиент без активного лимита попадает в «Заявку».
  persona('client.home', 'client_active', '/', heading('limit.available')),
  persona('client.home.purchase_pending', 'client_purchase_pending', '/c/home', heading('purchases.title')),
  persona('client.home.purchase_action', 'client_on_schedule', '/c/home', heading('purchases.title')),
  persona('client.home.upload_order', 'client_on_schedule', '/c/home', async (page, lang) => {
    const name = tr(lang, 'purchases.upload_po');
    await page.getByRole('button', { name }).click();
    const dialog = page.getByRole('dialog', { name });
    await expect(dialog.getByRole('button', { name: tr(lang, 'purchases.download_order') }).first()).toBeEnabled();
    await dialog.evaluate((el) => Promise.all(el.getAnimations({ subtree: true }).map((animation) => animation.finished)));
  }),
  // Два лимита: покупки и платежи по обеим заявкам, просроченный взнос первым.
  persona('client.home.repayments', 'client_repaying', '/', heading('home.payments.title')),
  persona('client.home.due_soon', 'payment-due-soon', '/', async (page) => {
    await expect(page.locator('#repayments').getByRole('listitem').nth(1)).toContainText('5,500');
  }),
  persona('client.home.partial', 'payment-partial', '/', async (page, lang) => {
    await expect(page.getByText(tr(lang, 'repayments.overdue_total'))).toBeVisible();
  }),
  persona('client.home.partial_details', 'payment-partial', '/', async (page, lang) => {
    await page.locator('#repayments').getByRole('listitem').first().getByRole('button').click();
    const panel = page.getByRole('dialog');
    await expect(panel.getByRole('table', { name: tr(lang, 'repayments.details.transactions') })).toBeVisible();
    await expect(panel.getByText(tr(lang, 'purchases.payment_deal'), { exact: true }).locator('..').getByRole('button')).toBeVisible();
    await panel.evaluate((el) => Promise.all(el.getAnimations({ subtree: true }).map((a) => a.finished)));
  }),
  persona('client.home.repayment_details', 'client_first_purchase', '/c/home', async (page, lang) => {
    await page.locator('#repayments').getByRole('listitem').first().getByRole('button').first().click();
    const panel = page.getByRole('dialog', { name: tr(lang, 'repayments.details.title') });
    await expect(panel.getByRole('link', { name: tr(lang, 'repayments.how_to_pay.cta') })).toBeVisible();
    const purchaseField = panel.getByText(tr(lang, 'purchases.payment_deal'), { exact: true }).locator('..');
    await expect(purchaseField.getByRole('button')).toBeVisible();
    await panel.evaluate((el) => Promise.all(el.getAnimations({ subtree: true }).map((a) => a.finished)));
  }),
  persona('client.home.purchase', 'client_active', '/c/home', async (page, lang) => {
    await page.getByRole('button', { name: tr(lang, 'home.purchase.cta') }).click();
    const dialog = page.getByRole('dialog', { name: tr(lang, 'home.purchase.title') });
    await expect(dialog).toBeVisible();
    // Снимок — после анимации появления (на 768 окно иначе снималось полупрозрачным).
    await dialog.evaluate((el) => Promise.all(el.getAnimations({ subtree: true }).map((a) => a.finished)));
  }),
  persona('client.home.quotation_menu', 'client_active', '/c/home', async (page, lang) => {
    await page.getByRole('button', { name: tr(lang, 'home.purchase.cta') }).click();
    const dialog = page.getByRole('dialog', { name: tr(lang, 'home.purchase.title') });
    const name = 'quotation.pdf';
    await dialog.locator('input[type=file]').first().setInputFiles({ name, mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4') });
    await dialog.getByRole('button', { name: tr(lang, 'documents.file.actions', { name }) }).click();
    await expect(page.getByRole('menuitem', { name: tr(lang, 'documents.file.replace') })).toBeVisible();
    await page.getByRole('menu').evaluate((el) => Promise.all(el.getAnimations({ subtree: true }).map((animation) => animation.finished)));
  }),
  persona('client.documents', 'client_new', '/c/documents', heading('documents.title')),
  // Этапы «Заявки» после одобрения (A-063): «Решение», «Подписание», «Лимит одобрен» и подробности заявки.
  persona('client.application.decision', 'client_offer_pending', '/c/documents', heading('documents.title')),
  persona('client.application.signing', 'client_signing_partial', '/c/documents', heading('documents.title')),
  persona('client.signing', 'client_signing_partial', '/c/documents/sign', heading('signing.title')),
  persona('client.application.approved', 'client_active', '/c/documents', heading('application.summary.title')),
  persona('client.application.details', 'client_active', '/c/documents', async (page, lang) => {
    await page.getByRole('button', { name: tr(lang, 'application.summary.open') }).click();
    const panel = page.getByRole('dialog', { name: tr(lang, 'application.details.title') });
    await expect(panel).toBeVisible();
    await panel.evaluate((el) => Promise.all(el.getAnimations().map((animation) => animation.finished)));
  }),
  persona('client.help', 'client_active', '/c/help', heading('help.title')),
  persona('supplier.home', 'supplier_active', '/s/home', heading('stub.coming_soon.title')),
  // Экран «Заявка» поставщика по этапам (TD-001): документы, проверка, договор, партнёр со ссылкой, Declined, Lost.
  persona('supplier.application.documents', 'supplier_new', '/s/documents', heading('documents.title')),
  persona('supplier.application.review', 'supplier_review', '/s/documents', heading('documents.title')),
  persona('supplier.application.contract', 'supplier_contract', '/s/documents', heading('supplier.contract.title')),
  persona('supplier.application.partner', 'supplier_partner', '/s/documents', heading('supplier.partner.title')),
  persona('supplier.application.declined', 'supplier_declined', '/s/documents', heading('supplier.declined.title')),
  persona('supplier.application.paused', 'supplier_lost', '/s/documents', heading('supplier.paused.title')),
  persona('supplier.help', 'supplier_active', '/s/help', heading('help.title')),
];
