import { asPersona, expect, test, tr } from './fixtures';

for (const { lang, persona, path, business } of [
  { lang: 'en', persona: 'client_active', path: '/c/help', business: 'Ufuq Office Furniture' },
  { lang: 'ar', persona: 'supplier_active', path: '/s/help', business: 'Bayt Al Khayr Wholesale' },
] as const) {
  test(`@smoke Profile · ${persona} · ${lang} — редактирование и сохранение контактов`, async ({ page }) => {
    await asPersona(page, persona, lang, path);
    const main = page.getByRole('main');
    const field = (key: string, suffix = '') => main.getByRole('textbox', { name: tr(lang, 'settings.' + key) + suffix, exact: true });
    const button = (key: string, suffix = '') => main.getByRole('button', { name: tr(lang, 'settings.' + key) + suffix, exact: true });
    const save = button('save');
    const title = main.getByRole('heading', { level: 1, name: tr(lang, 'nav.settings') });
    await expect(title).toBeVisible();
    await expect(field('businessName')).toHaveValue(business);
    await expect(field('businessName')).toBeDisabled();
    const primaryPhone = field('phone');
    await expect(primaryPhone).toBeDisabled();
    await expect(primaryPhone).toHaveCSS('cursor', 'default');
    const originalPhone = await primaryPhone.inputValue();
    expect(originalPhone).not.toBe('');
    // Заголовок и поле на всю ширину должны совпадать по обоим краям в LTR и RTL.
    const heading = await title.boundingBox();
    const email = await field('email').boundingBox();
    expect(email?.x).toEqual(heading?.x);
    expect(email?.width).toEqual(heading?.width);
    const checkCursor = async (input: ReturnType<typeof field>) => {
      await expect(input).toHaveCSS('cursor', 'pointer');
      await input.focus();
      await expect(input).toHaveCSS('cursor', 'text');
      await input.blur();
      await expect(input).toHaveCSS('cursor', 'pointer');
    };
    for (const key of ['name', 'email', 'social']) await checkCursor(field(key));
    const checkAddButton = async (group: 'phone' | 'social', suffix = '') => {
      const add = button(group === 'phone' ? 'addPhone' : 'addSocial');
      await expect(add).toHaveAttribute('data-size', 'sm');
      const last = await field(group, suffix).boundingBox();
      const action = await add.boundingBox();
      if (!last || !action) throw new Error('Не видны поле или кнопка добавления');
      expect(action.y).toBeGreaterThanOrEqual(last.y + last.height);
    };
    await checkAddButton('phone');
    await checkAddButton('social');
    await expect(save).toHaveCount(0);
    await field('name').fill('Noura');
    await expect(save).toBeVisible();
    await field('name').clear();
    await expect(save).toHaveCount(0);

    await field('name').fill('نورة');
    await button('addPhone').click();
    await expect(field('phone', ' 2')).toBeFocused();
    await checkAddButton('phone', ' 2');
    await field('phone', ' 2').fill('+966500000032');
    await field('social').fill('@example');
    await button('addSocial').click();
    await expect(field('social', ' 2')).toBeFocused();
    await checkAddButton('social', ' 2');
    await field('social', ' 2').fill('https://example.com/noura');
    await field('email').fill('invalid');
    await save.click();
    await expect(field('email')).toHaveAccessibleDescription(tr(lang, 'settings.invalidEmail'));
    await field('email').fill('noura@example.com');
    await save.click();
    const toast = page.locator('[data-sonner-toast]').filter({ hasText: tr(lang, 'settings.saved') });
    await expect(toast.locator('svg.text-status-done')).toBeVisible();
    await expect(save).toHaveCount(0);

    await page.reload();
    await expect(field('name')).toHaveValue('نورة');
    await expect(field('businessName')).toHaveValue(business);
    await expect(primaryPhone).toBeDisabled();
    await expect(primaryPhone).toHaveValue(originalPhone);
    await expect(field('phone', ' 2')).toHaveValue('+966500000032');
    await checkCursor(field('phone', ' 2'));
    await expect(field('email')).toHaveValue('noura@example.com');
    await expect(field('social')).toHaveValue('@example');
    await expect(field('social', ' 2')).toHaveValue('https://example.com/noura');
    await button('removePhone', ' 2').click();
    await expect(button('addPhone')).toBeFocused();
    await button('removeSocial', ' 2').click();
    await checkAddButton('phone');
    await checkAddButton('social');
    await save.click();
    await expect(save).toHaveCount(0);
    await page.reload();
    await expect(field('name')).toHaveValue('نورة');
    await expect(primaryPhone).toHaveValue(originalPhone);
    await expect(field('phone', ' 2')).toHaveCount(0);
    await expect(field('social', ' 2')).toHaveCount(0);
  });
}

test('Profile — при смене аккаунта в другой вкладке старый черновик не переносится', async ({ page, context }) => {
  await asPersona(page, 'client_new', 'en', '/c/help');
  const field = (key: string) => page.getByRole('textbox', { name: tr('en', 'settings.' + key), exact: true });
  await field('name').fill('Draft');
  const other = await context.newPage();
  await asPersona(other, 'client_submitted', 'en', '/c/help');
  await expect(other.getByRole('textbox', { name: tr('en', 'settings.businessName') })).toHaveValue('Danah Medical Supplies');
  await other.close();
  // Обновление сессии при возврате на вкладку. Данные компании ещё находятся в пятиминутном кэше.
  await page.clock.fastForward(61_000);
  await page.bringToFront();
  await page.evaluate(() => window.dispatchEvent(new Event('visibilitychange')));
  await expect(field('businessName')).toHaveValue('Danah Medical Supplies');
  await expect(field('name')).toHaveValue('');
  await expect(page.getByRole('button', { name: tr('en', 'settings.save') })).toHaveCount(0);
});
