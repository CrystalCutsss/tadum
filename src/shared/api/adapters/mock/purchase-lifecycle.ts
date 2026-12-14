import { STATUS_POLL_INTERVAL_MS } from '@/shared/config';
import { toDate } from '@/shared/lib';

import { installmentsFor, sar } from '../../fixtures/build';
import type { PersonaGraph } from '../../fixtures/types';

// Условное предложение для интерактивного прототипа. Значения не извлекаются из файла клиента.
const demoOffer = { supplier: 'Al Noor Trading', amount: sar(3_000), installments: 6 };

/** Внешние шаги поставщика и выставление инвойса имитируются только для сделок, запущенных в этом демо. */
export function settlePurchases(graph: PersonaGraph, now: number): boolean {
  if (graph.applications.at(-1)?.account_blocked) return false;
  let changed = false;
  for (const deal of graph.deals) {
    if (!deal.next_update_at || deal.next_update_at > toDate(now).toISOString()) continue;
    changed = true;
    const next = toDate(now + STATUS_POLL_INTERVAL_MS).toISOString();
    switch (deal.purchase_stage) {
      case 'quotation':
        deal.purchase_stage = 'waiting_po';
        deal.supplier_id = 'sup_demo_quote';
        deal.supplier_name = demoOffer.supplier;
        deal.amount = demoOffer.amount;
        deal.documents?.push({ kind: 'tadum_quote' });
        delete deal.next_update_at;
        break;
      case 'preparing_delivery':
        deal.purchase_stage = 'delivery';
        deal.stage = 'approved';
        deal.outstanding = deal.amount;
        deal.next_update_at = next;
        break;
      case 'delivery':
        deal.purchase_stage = 'preparing_invoice';
        deal.next_update_at = next;
        break;
      case 'preparing_invoice':
        deal.purchase_stage = 'completed';
        deal.stage = 'payment_done';
        deal.paid_at = toDate(now).toISOString();
        deal.documents?.push({ kind: 'invoice' });
        graph.installments = [...(graph.installments ?? []), ...installmentsFor(deal, deal.supplier_name ?? demoOffer.supplier, now, { count: demoOffer.installments })];
        delete deal.next_update_at;
        break;
      default:
        delete deal.next_update_at;
    }
  }
  return changed;
}
