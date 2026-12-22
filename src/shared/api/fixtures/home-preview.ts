import { ago, installmentsFor, riyadhDate, sar } from './build';
import type { PersonaGraph } from './types';

/** Варианты исходного графа для вкладок витрины. После выбора пункта действуют обычные операции мока. */
export function applyHomePreview(graph: PersonaGraph, mode: string | undefined, now: number): void {
  if (!mode || graph.persona_id !== 'client_on_schedule') return;
  const order = graph.deals.find((deal) => deal.purchase_stage === 'waiting_po');
  if (!order) return;

  switch (mode) {
    case 'quotation':
      order.purchase_stage = 'quotation';
      order.amount = sar(0);
      graph.deals = [order];
      graph.installments = [];
      break;
    case 'preparing_delivery':
      order.purchase_stage = mode;
      break;
    case 'delivery':
    case 'preparing_invoice':
      order.purchase_stage = mode;
      order.stage = 'approved';
      order.outstanding = order.amount;
      break;
    case 'limit_full':
      for (const limit of graph.limits) limit.approved = limit.used;
      break;
    case 'many':
      for (let i = 1; i <= 24; i++) {
        graph.deals.push({
          ...order, id: `deal_cos_quote_${i}`, created_at: ago(now, { days: i + 1 }),
          purchase_stage: 'quotation', amount: sar(0),
        });
      }
      break;
    case 'partial': {
      const deal = graph.deals.find((item) => item.stage === 'payment_done');
      const limit = graph.limits.find((item) => item.application_id === deal?.application_id);
      const application = graph.applications.find((item) => item.id === deal?.application_id);
      if (!deal?.supplier_name || !limit || !application) break;

      application.created_at = ago(now, { days: 160 });
      limit.activated_at = ago(now, { days: 140 });
      deal.created_at = ago(now, { days: 130 });
      deal.paid_at = ago(now, { days: 125 });
      // Четыре взноса по 7 500 SAR. Два внесения на каждый, остатки 6 000, 5 500, 5 000 и 4 500 SAR.
      const date = (days: number) => riyadhDate(Date.parse(ago(now, { days })));
      graph.installments = installmentsFor(deal, deal.supplier_name, now, { count: 4 }).map((item, index) => ({
        ...item,
        transactions: [
          { date: date(92 - index * 30), amount: sar(1_000 + index * 500) },
          { date: date(94 - index * 30), amount: sar(500) },
        ],
      }));
      deal.outstanding = sar(21_000);
      limit.used = deal.outstanding;
      limit.available = sar(79_000);
      break;
    }
    case 'all_paid':
      graph.deals = graph.deals.filter((deal) => deal.stage === 'payment_done');
      for (const deal of graph.deals) {
        deal.stage = 'repaid';
        deal.outstanding = sar(0);
      }
      for (const installment of graph.installments ?? []) {
        installment.status = 'paid';
        installment.paid_at = ago(now, { days: 1 });
      }
      break;
  }
}
