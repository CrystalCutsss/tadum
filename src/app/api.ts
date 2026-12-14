// Подключение портов: мок получает бизнес-правила из entities (shared их не импортирует).
import {
  clientNextStep,
  deriveClientStatus,
  derivePermissionState,
  deriveSupplierViewStatus,
} from '@/entities/application';
import { findDocumentType, hintFor, isSameFile, settleDocumentStatus, transitionDocument } from '@/entities/document';
import { computeLimitAmounts, computeTurnover, isChecklistCompleted } from '@/entities/limit';
import { initialActiveRole, resolveRoles } from '@/entities/session';
import { deriveSupplierStatus, supplierNextStep } from '@/entities/supplier';
import { setAnalyticsContext } from '@/shared/analytics';
import {
  PERSONA_IDS,
  configureApi,
  demoLoginVariant,
  demoPersona,
  getApi,
  personaFromParam,
  type MockDomain,
} from '@/shared/api';
import { resolveHomePreview } from '@/shared/config';
import { dismissInitialHomePreview, setHomePreviewCase } from '@/shared/lib';

export const mockDomain: MockDomain = {
  deriveClientStatus,
  derivePermissionState,
  deriveSupplierViewStatus,
  clientNextStep,
  supplierNextStep,
  deriveSupplierStatus,
  computeLimitAmounts,
  computeTurnover,
  isChecklistCompleted,
  transitionDocument,
  settleDocumentStatus,
  isSameFile,
  resolveRoles,
  initialActiveRole,
  hintFor,
  prevalidationRules: (key) => findDocumentType(key)?.prevalidation_rules ?? [],
};

export const landingUrl: string = import.meta.env.VITE_LANDING_URL ?? 'https://tadum.sa';

/**
 * Демо-режим: `?persona=<id>` (01-entities.md §6) выбирает персону мока и сразу входит под ней.
 * Параметр остаётся в адресе (ссылку можно отправить коллеге, 01-cabinet-structure.md §8); персона сбрасывается
 * к фикстуре только при смене — перезагрузка той же ссылки состояние не теряет. Демо включено, пока
 * VITE_DEMO_PANEL не равен 0 (прод); литерал `get('persona')` — маркер `check:demo-excluded`.
 */
async function applyPersonaFromUrl(): Promise<void> {
  const search = new URL(window.location.href).searchParams;
  const requested = search.get('persona');
  const item = requested ?? demoPersona.homeItem();
  if (!item) return;
  const normalized = personaFromParam(item)!;
  const selected = await resolveHomePreview(item, normalized, search.get('case'));
  const persona = selected?.persona ?? normalized;
  const selection = selected?.id ?? persona;
  const mode = selected?.mode;
  setHomePreviewCase(mode);
  if (!requested) {
    // После перехода внутри кабинета URL может уже не содержать параметры меню.
    // Перезагрузка использует данные этой вкладки и оставляет закрытые панели закрытыми.
    dismissInitialHomePreview();
    return;
  }
  if (!selected) demoPersona.clearHomeItem();
  // Любой пункт меню витрины задаёт вариант входа: особые варианты — только у своих пунктов (A-071, A-074).
  const loginVariant = demoLoginVariant.fromItem(persona);
  demoLoginVariant.set(loginVariant ?? 'plain');
  if (loginVariant) {
    // Пункты входа начинают с экрана входа, даже если в этом браузере уже открыт кабинет другой персоны.
    await (await getApi()).auth.logout();
    return;
  }
  // Сценарии Home для превью используют обычные персоны и действия демо.
  const basePersona = persona === 'client_purchase_pending' || persona === 'client_blocked'
    ? 'client_active'
    : persona === 'client_blocked_overdue' ? 'client_first_purchase' : persona;
  if (!(PERSONA_IDS as readonly string[]).includes(basePersona)) return;
  setAnalyticsContext({ persona: basePersona });
  const api = await getApi();
  // Та же персона уже выбрана — состояние не трогаем (перезагрузка ссылки не теряет загрузки). Но если сохранённое
  // состояние мока сброшено (новая версия схемы, 2026-11-11) и сессии нет — входим заново, иначе ссылка ведёт на /login.
  // Истёкшая сессия бросает ошибку — её оставляем: экран «Сессия истекла» (SC-10).
  if (!mode && demoPersona.get() === selection && (await api.auth.getSession().catch(() => 'expired' as const)) !== null) return;
  api.demo?.setPersona(basePersona);
  if (persona === 'client_purchase_pending') {
    api.demo?.createDeal({ amount_minor: 300_000, currency: 'SAR' }, 'sup_ext_01');
  } else if (persona === 'client_blocked' || persona === 'client_blocked_overdue') {
    api.demo?.uwReject();
  }
  if (selected) demoPersona.setHomeItem(selection);
  else demoPersona.set(selection);
}

/** Готово, когда персона из ?persona= применена: гарды маршрутов спрашивают сессию уже у неё. */
export async function initApi(): Promise<void> {
  const mode = import.meta.env.VITE_API_MODE ?? 'mock';
  configureApi({ mode, domain: mockDomain, landingUrl });
  if (mode === 'mock' && import.meta.env.VITE_DEMO_PANEL !== '0') await applyPersonaFromUrl();
}
