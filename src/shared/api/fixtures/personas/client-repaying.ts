// client_repaying — client_owner; клиент платит по графику (D-104), два лимита по двум заявкам (D-105, 01-entities.md §6).
// Старая заявка: лимит 150 000, сделка 60 000 оплачена поставщику 95 дней назад — два взноса оплачены, у третьего
// срок прошёл 5 дней назад (остаток 20 000). Текущая заявка: лимит 100 000, сделка 30 000 оплачена 10 дней назад —
// три взноса впереди, и сделка 15 000 одобрена, ещё не оплачена поставщику (использовано 45 000).
import type { Application } from '../../ports/schemas';
import { CLIENT_BASE_KEYS, ago, checklist, documentSet, installmentsFor, phone, sar, uploaded } from '../build';
import type { PersonaFixture } from '../types';

const app = (id: string, set: string, limit: string, createdDays: number, updatedDays: number, now: number): Application => ({
  id,
  company_id: 'cmp_crp',
  odoo_stage: 'Payment done',
  client_status: 'first_purchase',
  permission_state: 'active',
  next_step: { owner: 'none', text_key: 'next_step.first_purchase_done' },
  current_document_set_id: set,
  limit_id: limit,
  created_at: ago(now, { days: createdDays }),
  updated_at: ago(now, { days: updatedDays }),
  source: { channel: 'direct' },
});

export const clientRepaying: PersonaFixture = (now) => {
  const old = ago(now, { days: 130 });
  const recent = ago(now, { days: 40 });
  const first = {
    id: 'deal_crp_1',
    created_at: ago(now, { days: 100 }),
    application_id: 'app_crp_1',
    supplier_id: 'sup_ext_01',
    supplier_name: 'Al Noor Trading',
    amount: sar(60_000),
    stage: 'payment_done' as const,
    outstanding: sar(20_000),
    paid_at: ago(now, { days: 95 }),
  };
  const second = {
    id: 'deal_crp_2',
    created_at: ago(now, { days: 15 }),
    application_id: 'app_crp_2',
    supplier_id: 'sup_ext_02',
    supplier_name: 'Riyadh Packaging Co.',
    amount: sar(30_000),
    stage: 'payment_done' as const,
    outstanding: sar(30_000),
    paid_at: ago(now, { days: 10 }),
  };
  const third = {
    id: 'deal_crp_3',
    created_at: ago(now, { days: 3 }),
    application_id: 'app_crp_2',
    supplier_id: 'sup_ext_01',
    supplier_name: 'Al Noor Trading',
    amount: sar(15_000),
    stage: 'approved' as const,
    outstanding: sar(15_000),
  };
  return {
    persona_id: 'client_repaying',
    phone: phone(23),
    company: { id: 'cmp_crp', name: 'Nakheel Home Supplies', name_ar: 'نخيل للمستلزمات المنزلية', cr_number: '1010000023' },
    applications: [app('app_crp_1', 'set_crp_1', 'lim_crp_1', 140, 95, now), app('app_crp_2', 'set_crp_2', 'lim_crp_2', 50, 10, now)],
    leads: [
      { application_id: 'app_crp_1', phone: phone(123), lead_main_owner_phone: phone(23) },
      { application_id: 'app_crp_2', phone: phone(123), lead_main_owner_phone: phone(23) },
    ],
    document_sets: [
      documentSet({
        id: 'set_crp_1',
        owner: { kind: 'application', id: 'app_crp_1' },
        round: 1,
        status: 'completed',
        submitted_at: old,
        documents: CLIENT_BASE_KEYS.map((key) => uploaded('set_crp_1', key, 'approved', old)),
      }),
      documentSet({
        id: 'set_crp_2',
        owner: { kind: 'application', id: 'app_crp_2' },
        round: 1,
        status: 'completed',
        submitted_at: recent,
        documents: CLIENT_BASE_KEYS.map((key) => uploaded('set_crp_2', key, 'approved', recent)),
      }),
    ],
    limits: [
      {
        id: 'lim_crp_1',
        application_id: 'app_crp_1',
        status: 'active',
        approved: sar(150_000),
        used: sar(20_000),
        available: sar(130_000),
        checklist: checklist('done', 'done'),
        activated_at: ago(now, { days: 110 }),
      },
      {
        id: 'lim_crp_2',
        application_id: 'app_crp_2',
        status: 'active',
        approved: sar(100_000),
        used: sar(45_000),
        available: sar(55_000),
        checklist: checklist('done', 'done'),
        activated_at: ago(now, { days: 30 }),
      },
    ],
    deals: [first, second, third],
    installments: [
      ...installmentsFor(first, first.supplier_name, now, { count: 3, paid: 2 }),
      ...installmentsFor(second, second.supplier_name, now, { count: 3 }),
    ],
    supplier: null,
    referrals: [],
  };
};
