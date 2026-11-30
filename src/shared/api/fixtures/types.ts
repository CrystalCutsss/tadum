// Граф данных персоны: всё, что «знает бэкенд» об одном номере телефона.

import type { Application, Company, Deal, DocumentSet, Installment, Limit, OdooStage, Supplier } from '../ports/schemas';

export const PERSONA_IDS = [
  'client_new',
  'client_partial',
  'client_rejected',
  'client_submitted',
  'client_more_docs',
  'client_approved_unsigned',
  'client_offer_pending',
  'client_signing_partial',
  'client_limit_cancelled',
  'client_active',
  'client_first_purchase',
  'client_repaying',
  'client_on_schedule',
  'client_closed_rejected',
  'client_closed_lost',
  'supplier_new',
  'supplier_review',
  'supplier_contract',
  'supplier_partner',
  'supplier_active',
  'supplier_declined',
  'supplier_lost',
  'unknown_phone',
] as const;

export type PersonaId = (typeof PERSONA_IDS)[number];

/** Номера crm.lead заявки: по ним resolveRoles находит client_contact / client_owner. */
interface Lead {
  application_id: string;
  phone: string;
  lead_main_owner_phone?: string;
}

/** Заявка компании, приведённой поставщиком; проекция ReferredClient строится из неё и сделок. */
export interface Referral {
  application_id: string;
  company_name: string;
  applied_at: string;
  updated_at: string;
  odoo_stage: OdooStage;
  attribution: 'referral_link' | 'manual';
}

export interface PersonaGraph {
  persona_id: PersonaId;
  /** Номер для входа. */
  phone: string;
  company: Company | null;
  /** Все заявки компании по порядку создания; текущая — последняя. */
  applications: Application[];
  leads: Lead[];
  /** Комплекты клиента и поставщика хранятся вместе, различаются по owner (SP-03 §7). */
  document_sets: DocumentSet[];
  limits: Limit[];
  /** Сделки клиента и сделки приведённых клиентов поставщика. */
  deals: Deal[];
  /** Взносы по оплаченным сделкам клиента (D-102); нет — графика нет. */
  installments?: Installment[];
  supplier: Supplier | null;
  referrals: Referral[];
}

/** Фикстура строит граф от текущего времени: даты — смещения от clock.now(). */
export type PersonaFixture = (now: number) => PersonaGraph;
