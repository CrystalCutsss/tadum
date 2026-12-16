// Сценарии v1 (мастер-промпт 6d п.2): вход, персоны, роли dual, поставщик, неизвестный номер, истечение сессии.
// @smoke — входят в test:e2e:smoke (android-chrome, в verify).
import type { Page } from '@playwright/test';

import { asPersona, enterCode, expect, openAccountMenu, openSidebar, signIn, test, tr } from './fixtures';

// Главная клиента — только при активном лимите (D-098, TD-002): клиент без него после входа попадает в «Заявку»
// (/c/documents), пункта «Home» в меню нет. Персона проверяется по названию компании в аккаунте сайдбара.
const application = (lang: 'ar' | 'en') => ({ name: tr(lang, 'documents.title'), level: 1 });
const homeNav = (page: Page, lang: 'ar' | 'en') => page.getByRole('navigation', { name: tr(lang, 'nav.main') }).getByRole('link', { name: tr(lang, 'nav.home') });
// Имя кнопки аккаунта начинается с «Аккаунт» (nav-account.tsx); якорь ^ — чтобы не совпасть с «Помощь: …выписка по счёту» на «Заявке».
const account = (page: Page, lang: 'ar' | 'en') => page.getByRole('button', { name: new RegExp(`^${tr(lang, 'nav.account')}`) });

test('@smoke client_new → вход (0000) → /c/documents: «Заявка», без пункта Home, компания в аккаунте', async ({ page }) => {
  await signIn(page, 'ar', '500000001');
  await expect(page).toHaveURL(/\/c\/documents$/);
  await expect(page.getByRole('heading', application('ar'))).toBeVisible();
  await openSidebar(page, 'ar');
  await expect(account(page, 'ar')).toContainText('رمال الشرق للتجارة');
  await expect(homeNav(page, 'ar')).toHaveCount(0);
  // Прямой переход на главную без активного лимита — тоже «Заявка», без ошибки (SC-07 A11).
  await page.goto('/c/home');
  await expect(page).toHaveURL(/\/c\/documents$/);
  await expect(page.getByRole('heading', application('ar'))).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  // Заголовок вкладки по экрану, бренд латиницей (D-052).
  await expect(page).toHaveTitle(tr('ar', 'meta.title', { page: tr('ar', 'nav.application') }));
});

const personas = [
  { id: 'client_submitted', company: 'Danah Medical Supplies' },
  { id: 'client_approved_unsigned', company: 'Barq Logistics' },
  { id: 'client_closed_rejected', company: 'Wadi Hanifa Contracting' },
] as const;

for (const p of personas) {
  test(`@smoke ?persona=${p.id} открывает кабинет этой компании`, async ({ page }) => {
    await asPersona(page, p.id);
    await expect(page).toHaveURL(/\/c\/documents/);
    await expect(page.getByRole('heading', application('en'))).toBeVisible();
    await openSidebar(page, 'en');
    await expect(account(page, 'en')).toContainText(p.company);
  });
}

test('?persona= через дефис (меню просмотрщика Proto) открывает ту же персону', async ({ page }) => {
  await asPersona(page, 'client-submitted');
  await expect(page).toHaveURL(/\/c\/documents/);
  await openSidebar(page, 'en');
  await expect(account(page, 'en')).toContainText('Danah Medical Supplies');
});

// Вход поставщика — на экран «Заявка», пока нет главной (Кирилл 2026-11-24, TD-001 §12).
test('@smoke supplier_active → /s/documents', async ({ page }) => {
  await asPersona(page, 'supplier_active');
  await expect(page).toHaveURL(/\/s\/documents/);
  // Название поставщика — в аккаунте внизу сайдбара (решение Кирилла 2026-11-06).
  await openSidebar(page, 'en');
  await expect(account(page, 'en')).toContainText('Bayt Al Khayr Wholesale');
});

test('@smoke unknown_phone → /not-found без сессии', async ({ page }) => {
  await signIn(page, 'en', '500000014');
  await expect(page).toHaveURL(/\/not-found$/);
  await expect(page.getByRole('heading', { name: tr('en', 'auth.not_found.title') })).toBeVisible();
  await page.goto('/c/home');
  await expect(page).toHaveURL(/\/login/);
});

test('@smoke истёкшая сессия → /session-expired → вход → возврат на /c/home', async ({ page }) => {
  await asPersona(page, 'client_active');
  await expect(page).toHaveURL(/\/c\/home/);
  // Демо-панели нет (Кирилл 2026-11-06): истекаем сессию прямо в состоянии мока и перезагружаем страницу.
  // Правка состояния — скриптом до запуска приложения при перезагрузке, один раз: если менять его на открытой странице,
  // запрос, ещё идущий после входа, получает 401 и мок обнуляет сессию — после перезагрузки вместо /session-expired
  // открывается /login (плавающее падение, 2026-11-11).
  await page.addInitScript(() => {
    if (sessionStorage.getItem('e2e:session-expired')) return;
    sessionStorage.setItem('e2e:session-expired', '1');
    const key = Object.keys(localStorage).find((k) => k.endsWith(':mock:active'));
    if (!key) throw new Error('no mock state');
    const state = JSON.parse(localStorage.getItem(key)!) as { session: { expired: boolean } };
    state.session.expired = true;
    localStorage.setItem(key, JSON.stringify(state));
  });
  await page.reload();
  await expect(page).toHaveURL(/\/session-expired$/);
  await page.getByRole('link', { name: tr('en', 'auth.expired.login') }).click();
  await expect(page).toHaveURL(/\/login$/);
  // returnTo хранится в sessionStorage (SC-01 §7) — после входа открывается исходный маршрут.
  await page.getByRole('main').getByRole('textbox').fill('500000007');
  await page.getByRole('button', { name: tr('en', 'auth.phone.submit') }).click();
  await enterCode(page, 'en');
  await expect(page).toHaveURL(/\/c\/home$/);
});

test('A14: диплинк /c/documents?lang=en без сессии → /login → после входа /c/documents', async ({ page }) => {
  await page.goto('/c/documents?lang=en');
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await page.getByRole('main').getByRole('textbox').fill('500000001');
  await page.getByRole('button', { name: tr('en', 'auth.phone.submit') }).click();
  await enterCode(page, 'en');
  await expect(page).toHaveURL(/\/c\/documents$/);
});

test('SC-10: выход и «Назад» не показывают данные', async ({ page }) => {
  await asPersona(page, 'client_active', 'en');
  await expect(page).toHaveURL(/\/c\/home/);
  await openAccountMenu(page, 'en');
  await page.getByRole('menuitem', { name: tr('en', 'nav.settings') }).click();
  await expect(page).toHaveURL(/\/c\/help/);
  await expect(page.getByRole('heading', { name: tr('en', 'help.title'), level: 1 })).toBeVisible();
  await expect(page.getByRole('main').getByRole('button', { name: tr('en', 'help.logout') })).toHaveCount(0);
  // Ждём закрытия предыдущего меню до повторного нажатия кнопки аккаунта.
  await expect(page.getByRole('menu')).toHaveCount(0);
  await openAccountMenu(page, 'en');
  await page.getByRole('menuitem', { name: tr('en', 'help.logout') }).click();
  await page.getByRole('dialog').getByRole('button', { name: tr('en', 'help.logout') }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.goBack();
  await expect(page).toHaveURL(/\/login/);
  // Регрессия: запросы экрана, на который вернулись, отвечали 401 уже после редиректа на вход и уводили на
  // /session-expired. Ждём, пока они отработают (задержка мока до 250 мс × 4), и проверяем, что остались на входе.
  await page.waitForTimeout(1_500);
  await expect(page).toHaveURL(/\/login/);
});

test('@smoke client_active: компания в аккаунте; в демо переключатель ролей есть и у одной роли (Кирилл 2026-11-11)', async ({ page }) => {
  await asPersona(page, 'client_active');
  await openAccountMenu(page, 'en');
  await expect(account(page, 'en')).toContainText('Ufuq Office Furniture');
  await expect(page.getByRole('menuitemradio')).toHaveCount(2);
});

// Демо-переключение ролей (Кирилл 2026-11-11): у персоны с одной ролью в меню компании есть Client / Supplier;
// «Supplier» открывает кабинет поставщика, «Client» возвращает к той же клиентской персоне и её этапу.
test('client_signing_partial → Supplier → Client: демо-переключение ролей возвращает к заявке персоны', async ({ page }) => {
  await asPersona(page, 'client_signing_partial', 'en', '/c/documents');
  await expect(page.getByRole('link', { name: tr('en', 'signing.cta') })).toBeVisible();
  await openAccountMenu(page, 'en');
  await page.getByRole('menuitemradio', { name: tr('en', 'role.supplier') }).click();
  await expect(page).toHaveURL(/\/s\/documents/); // вход поставщика — на «Заявку» (TD-001 §12)
  await openSidebar(page, 'en');
  await expect(account(page, 'en')).toContainText('Bayt Al Khayr Wholesale');
  await openAccountMenu(page, 'en');
  await page.getByRole('menuitemradio', { name: tr('en', 'role.client') }).click();
  // Лимит ещё не активен — главной нет, клиент возвращается в «Заявку» своей персоны (D-098).
  await expect(page).toHaveURL(/\/c\/documents/);
  await expect(page.getByRole('link', { name: tr('en', 'signing.cta') })).toBeVisible();
});

test('@smoke меню витрины: «Вход: новый клиент» — номер → Contact name и Business name → код (A-074)', async ({ page }) => {
  const phone = () => page.getByRole('main').getByRole('textbox', { name: tr('en', 'auth.phone.label') });
  const contact = () => page.getByRole('textbox', { name: tr('en', 'auth.details.contact_name') });
  const business = () => page.getByRole('textbox', { name: tr('en', 'auth.details.business_name') });
  const getCode = () => page.getByRole('button', { name: tr('en', 'auth.phone.submit') });
  await asPersona(page, 'login-new-client');
  await expect(page).toHaveURL(/\/login$/);
  // Первый экран — только номер; код ещё не запрашивается.
  await expect(page.getByRole('textbox', { name: tr('en', 'auth.phone.business_name') })).toHaveCount(0);
  await phone().fill('500000001');
  await page.getByRole('button', { name: tr('en', 'auth.phone.continue') }).click();
  await expect(page).toHaveURL(/\/login\/details$/);
  await expect(page.getByRole('heading', { name: tr('en', 'auth.details.title') })).toBeVisible();
  // Простая проверка ввода: оба поля обязательные, в имени — только буквы.
  await expect(getCode()).toBeDisabled();
  await contact().fill('Ahmed 2');
  await contact().blur();
  await expect(page.getByText(tr('en', 'auth.details.contact_name_letters'))).toBeVisible();
  await contact().fill('Ahmed Al-Harbi');
  await business().fill(' ');
  await business().blur();
  await expect(page.getByText(tr('en', 'auth.details.business_name_required'))).toBeVisible();
  await expect(getCode()).toBeDisabled();
  await business().fill('Rimal Al Sharq');
  const joinSupplier = () => page.getByRole('checkbox', { name: tr('en', 'auth.details.join_supplier') });
  await joinSupplier().check();
  // Согласие отмечено по умолчанию и обязательно (Кирилл 2026-11-25): сняли — код не запросить.
  const consent = () => page.getByRole('checkbox').nth(1);
  await expect(consent()).toBeChecked();
  await consent().uncheck();
  await expect(getCode()).toBeDisabled();
  await consent().check();
  // «Change number» со второго шага: номер, имя и название сохранены (Кирилл 2026-11-25).
  await page.getByRole('button', { name: tr('en', 'auth.otp.change_phone') }).click();
  await expect(page).toHaveURL(/\/login$/);
  await expect(phone()).toHaveValue('50 000 0001');
  await page.getByRole('button', { name: tr('en', 'auth.phone.continue') }).click();
  await expect(contact()).toHaveValue('Ahmed Al-Harbi');
  await expect(business()).toHaveValue('Rimal Al Sharq');
  await expect(joinSupplier()).toBeChecked();
  await getCode().click();
  await enterCode(page, 'en');
  // Отмечен «Join as a supplier» — сразу кабинет поставщика, экран «Заявка» (Кирилл 2026-11-25).
  await expect(page).toHaveURL(/\/s\/documents/);
  // Без отметки — кабинет клиента.
  await asPersona(page, 'login-new-client');
  await phone().fill('500000001');
  await page.getByRole('button', { name: tr('en', 'auth.phone.continue') }).click();
  await contact().fill('Ahmed Al-Harbi');
  await business().fill('Rimal Al Sharq');
  await expect(joinSupplier()).not.toBeChecked();
  await consent().check();
  await getCode().click();
  await enterCode(page, 'en');
  await expect(page).toHaveURL(/\/c\/documents$/);
});

test('меню витрины: «Вход: новый поставщик» — согласие отмечено, поставщик — нет; с отметкой после кода кабинет поставщика (A-074)', async ({ page }) => {
  await asPersona(page, 'login-new-supplier');
  await expect(page).toHaveURL(/\/login$/);
  await page.getByRole('main').getByRole('textbox', { name: tr('en', 'auth.phone.label') }).fill('500000001');
  await page.getByRole('button', { name: tr('en', 'auth.phone.continue') }).click();
  // По умолчанию «Join as a supplier» снят, согласие отмечено (Кирилл 2026-11-25).
  const joinSupplier = page.getByRole('checkbox', { name: tr('en', 'auth.details.join_supplier') });
  await expect(joinSupplier).not.toBeChecked();
  await expect(page.getByRole('checkbox').nth(1)).toBeChecked();
  await joinSupplier.check();
  await page.getByRole('textbox', { name: tr('en', 'auth.details.contact_name') }).fill('Ahmed Al-Harbi');
  await page.getByRole('textbox', { name: tr('en', 'auth.details.business_name') }).fill('Rimal Al Sharq');
  await page.getByRole('button', { name: tr('en', 'auth.phone.submit') }).click();
  await enterCode(page, 'en');
  await expect(page).toHaveURL(/\/s\/documents/);
});

test('@smoke меню витрины: «Вход: номер и Business name» и «Вход по номеру» (A-071)', async ({ page }) => {
  const business = () => page.getByRole('textbox', { name: tr('en', 'auth.phone.business_name') });
  const phone = () => page.getByRole('main').getByRole('textbox', { name: tr('en', 'auth.phone.label') });
  // Пункт входа открывает экран входа, даже если в браузере уже открыт кабинет персоны.
  await asPersona(page, 'client_active');
  await expect(page).toHaveURL(/\/c\/home/);
  await asPersona(page, 'login-business-name');
  await expect(page).toHaveURL(/\/login$/);
  // Поле Business name обязательное: без него код не запросить.
  const submit = page.getByRole('button', { name: tr('en', 'auth.phone.submit') });
  await phone().fill('500000001');
  await expect(submit).toBeDisabled();
  await business().fill('Rimal Al Sharq');
  await submit.click();
  await enterCode(page, 'en');
  await expect(page).toHaveURL(/\/c\/documents$/);
  // Обычный вход — без поля.
  await asPersona(page, 'login');
  await expect(page).toHaveURL(/\/login$/);
  await expect(phone()).toBeVisible();
  await expect(business()).toHaveCount(0);
});
