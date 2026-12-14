// Пункты бокового меню и заголовки страниц кабинета.
// Решение Кирилла 2026-11-06: в основном меню только «Home» и «Documents», без вложенных страниц, у обеих ролей;
// «Помощь и настройки» открываются из меню аккаунта. У поставщика /s/documents — экран «Заявка» (TD-001); /s/home — заглушка.
// У клиента пункт называется «Application» (решение Кирилла 2026-11-10), маршрут прежний.
// Пункт «Home» у клиента — только при активном лимите, первым (D-098, бриф TD-002).
// Иконка «Документы» в меню — простая, без строк текста (решение Кирилла 2026-11-09); в карточках документов — подробная.
import { RiFileLine, RiHomeLine, type RemixiconComponentType } from '@remixicon/react';

import { ROUTES, type Family } from '@/shared/config';

type NavLabelKey = 'nav.home' | 'nav.documents' | 'nav.application';

export interface NavItem {
  to: string;
  labelKey: NavLabelKey;
  icon: RemixiconComponentType;
}

export const NAV: Readonly<Record<Family, readonly NavItem[]>> = {
  client: [
    { to: ROUTES.clientHome, labelKey: 'nav.home', icon: RiHomeLine },
    { to: ROUTES.clientDocuments, labelKey: 'nav.application', icon: RiFileLine },
  ],
  supplier: [
    { to: ROUTES.supplierHome, labelKey: 'nav.home', icon: RiHomeLine },
    { to: ROUTES.supplierDocuments, labelKey: 'nav.application', icon: RiFileLine },
  ],
};

export interface NavOptions {
  /** Клиенту доступна главная (hasClientHome, D-098). */
  clientHome: boolean;
  homeOnly?: boolean;
}

/** Пункты меню семьи: у клиента без активного лимита «Home» скрыт, первым остаётся «Application» (D-098). */
export function navFor(family: Family, { clientHome, homeOnly }: NavOptions): readonly NavItem[] {
  if (family === 'client' && homeOnly) return NAV.client.filter((n) => n.to === ROUTES.clientHome);
  if (family === 'client' && !clientHome) return NAV.client.filter((n) => n.to !== ROUTES.clientHome);
  return NAV[family];
}

/** Крошка шапки: последняя — текущая страница; предыдущие (на будущее) — ссылки. */
export interface Crumb {
  labelKey: NavLabelKey | 'help.title' | 'signing.title';
  to?: string;
}

const HELP: Readonly<Record<Family, string>> = { client: ROUTES.clientHelp, supplier: ROUTES.supplierHelp };

/**
 * Хлебные крошки по пути. Один уровень — заголовок страницы (в шапке не показывается); вложенные экраны добавляют
 * родителя со ссылкой; кнопки «Назад» на вложенных экранах нет, только крошки (решение Кирилла 2026-11-11).
 */
export function crumbsFor(family: Family, pathname: string): Crumb[] {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  if (path === HELP[family]) return [{ labelKey: 'help.title' }];
  // Экран подписания вложен в «Заявку» (D-083): «Application › Sign documents», родитель — ссылкой.
  if (family === 'client' && path === ROUTES.clientSigning) {
    return [{ labelKey: 'nav.application', to: ROUTES.clientDocuments }, { labelKey: 'signing.title' }];
  }
  const item = NAV[family].find((n) => path === n.to || path.startsWith(`${n.to}/`));
  return item ? [{ labelKey: item.labelKey }] : [];
}

/** Ссылка на экран «Помощь и настройки» семьи. */
export const settingsOf = (family: Family): string => HELP[family];
