// Реестр персон (01-entities.md §6). Идентификатор = значение `?persona=`.
// Подключается только динамическим импортом вместе с MockAdapter — не в первом чанке.
import type { PersonaFixture, PersonaId } from '../types';

import { clientActive } from './client-active';
import { clientApprovedUnsigned } from './client-approved-unsigned';
import { clientClosedLost } from './client-closed-lost';
import { clientClosedRejected } from './client-closed-rejected';
import { clientFirstPurchase } from './client-first-purchase';
import { clientOnSchedule } from './client-on-schedule';
import { clientLimitCancelled } from './client-limit-cancelled';
import { clientMoreDocs } from './client-more-docs';
import { clientNew } from './client-new';
import { clientOfferPending } from './client-offer-pending';
import { clientPartial } from './client-partial';
import { clientRejected } from './client-rejected';
import { clientRepaying } from './client-repaying';
import { clientSigningPartial } from './client-signing-partial';
import { clientSubmitted } from './client-submitted';
import { supplierActive } from './supplier-active';
import { supplierNew } from './supplier-new';
import { supplierContract, supplierDeclined, supplierLost, supplierPartner, supplierReview } from './supplier-stages';
import { unknownPhone } from './unknown-phone';

export const PERSONAS: Readonly<Record<PersonaId, PersonaFixture>> = {
  client_new: clientNew,
  client_partial: clientPartial,
  client_rejected: clientRejected,
  client_submitted: clientSubmitted,
  client_more_docs: clientMoreDocs,
  client_approved_unsigned: clientApprovedUnsigned,
  client_offer_pending: clientOfferPending,
  client_signing_partial: clientSigningPartial,
  client_limit_cancelled: clientLimitCancelled,
  client_active: clientActive,
  client_first_purchase: clientFirstPurchase,
  client_on_schedule: clientOnSchedule,
  client_repaying: clientRepaying,
  client_closed_rejected: clientClosedRejected,
  client_closed_lost: clientClosedLost,
  supplier_new: supplierNew,
  supplier_review: supplierReview,
  supplier_contract: supplierContract,
  supplier_partner: supplierPartner,
  supplier_active: supplierActive,
  supplier_declined: supplierDeclined,
  supplier_lost: supplierLost,
  unknown_phone: unknownPhone,
};
