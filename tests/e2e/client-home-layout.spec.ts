import { asPersona, expect, test, tr } from './fixtures';

for (const lang of ['en', 'ar'] as const) {
  test(`кнопка оплаты остаётся в строке при смене ширины · ${lang}`, async ({ page }) => {
    await asPersona(page, 'client_on_schedule', lang, '/c/home');
    const row = page.locator('#repayments').getByRole('listitem').first();
    const pay = row.getByRole('link', { name: tr(lang, 'repayments.how_to_pay.cta') });
    const details = row.getByRole('button');
    for (const width of [360, 1024, 1279, 1280, 1364]) {
      await page.setViewportSize({ width, height: 933 });
      await expect(pay).toBeVisible();
      const [action, info] = await Promise.all([pay.boundingBox(), details.boundingBox()]);
      expect(action!.y + action!.height / 2).toBeGreaterThan(info!.y);
      expect(action!.y + action!.height / 2).toBeLessThan(info!.y + info!.height);
      if (lang === 'en') expect(action!.x).toBeGreaterThanOrEqual(info!.x + info!.width - 1);
      else expect(info!.x).toBeGreaterThanOrEqual(action!.x + action!.width - 1);
    }
  });
}
