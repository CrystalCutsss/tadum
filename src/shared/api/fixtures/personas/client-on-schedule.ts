// client_on_schedule — client_owner; first_purchase, одна сделка payment_done (SC-07), все взносы впереди (A-086):
// сделка 30 000 оплачена поставщику 20 дней назад, 3 взноса по 10 000 — ближайший через 10 дней, просроченных нет;
// остаток 30 000 = использовано лимита. Нужна, чтобы показать обычную (синюю) карточку ближайшего платежа.
import { CLIENT_BASE_KEYS, ago, checklist, documentSet, installmentsFor, phone, sar, uploaded } from '../build';
import type { PersonaFixture } from '../types';

const SET = 'set_cos_1';

export const clientOnSchedule: PersonaFixture = (now) => {
  const t = ago(now, { days: 95 });
  const deal = {
    id: 'deal_cos_1',
    application_id: 'app_cos',
    supplier_id: 'sup_ext_01',
    supplier_name: 'Riyadh Packaging Co.',
    amount: sar(30_000),
    stage: 'payment_done' as const,
    outstanding: sar(30_000),
    created_at: ago(now, { days: 24 }),
    paid_at: ago(now, { days: 20 }),
  };
  return {
    persona_id: 'client_on_schedule',
    phone: phone(24),
    company: { id: 'cmp_cos', name: 'Waha Coffee Roasters', name_ar: 'واحة لتحميص القهوة', cr_number: '1010000024' },
    applications: [
      {
        id: 'app_cos',
        company_id: 'cmp_cos',
        odoo_stage: 'Payment done',
        client_status: 'first_purchase',
        permission_state: 'active',
        next_step: { owner: 'none', text_key: 'next_step.first_purchase_done' },
        current_document_set_id: SET,
        limit_id: 'lim_cos',
        created_at: ago(now, { days: 100 }),
        updated_at: ago(now, { days: 20 }),
        source: { supplier_id: 'sup_ext_01', channel: 'referral_link' },
      },
    ],
    leads: [{ application_id: 'app_cos', phone: phone(124), lead_main_owner_phone: phone(24) }],
    document_sets: [
      documentSet({
        id: SET,
        owner: { kind: 'application', id: 'app_cos' },
        round: 1,
        status: 'completed',
        submitted_at: t,
        documents: CLIENT_BASE_KEYS.map((key) => uploaded(SET, key, 'approved', t)),
      }),
    ],
    limits: [
      {
        id: 'lim_cos',
        application_id: 'app_cos',
        status: 'active',
        approved: sar(100_000),
        used: sar(30_000),
        available: sar(70_000),
        checklist: checklist('done', 'done'),
        activated_at: ago(now, { days: 80 }),
      },
    ],
    deals: [
      deal,
      { id: 'deal_cos_po', application_id: deal.application_id, supplier_id: deal.supplier_id, supplier_name: deal.supplier_name,
        amount: sar(8_000), outstanding: sar(0), stage: 'quotation', purchase_stage: 'waiting_po', created_at: ago(now, { days: 1 }) },
      { id: 'deal_cos_cancelled', application_id: deal.application_id, supplier_id: deal.supplier_id, supplier_name: deal.supplier_name,
        amount: sar(4_000), outstanding: sar(0), stage: 'cancelled', purchase_stage: 'cancelled', created_at: ago(now, { days: 7 }) },
    ],
    installments: installmentsFor(deal, deal.supplier_name, now, { count: 3, paid: 0 }),
    supplier: null,
    referrals: [],
  };
};
