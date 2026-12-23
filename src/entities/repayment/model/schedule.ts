// Правила блока «График платежей» (D-102, 01-entities.md §2.9a): просроченные взносы — первыми, затем ближайшие
// предстоящие; оплаченные — только в истории. Даты взносов — календарные дни по Эр-Рияду.
import type { Installment, Money } from '@/shared/api';
import { toDate } from '@/shared/lib';

const DAY = 86_400_000;
const RIYADH_OFFSET = 3 * 3_600_000;

/** В истории закрытого взноса показываем оплаченную сумму, для остальных — остаток. */
export function paymentAmount(item: Installment): Money {
  if (item.status === 'paid' || !item.transactions?.length) return item.amount;
  const received = item.transactions.reduce((sum, tx) => sum + tx.amount.amount_minor, 0);
  return { currency: 'SAR', amount_minor: Math.max(0, item.amount.amount_minor - received) };
}

/** Суммируем в халалах по всему графику, включая строки за пределами главной. */
export function overdueTotal(items: readonly Installment[]): Money {
  const total = items.reduce((sum, i) => i.status === 'overdue' ? sum + paymentAmount(i).amount_minor : sum, 0);
  return { currency: 'SAR', amount_minor: total };
}

/** Обычно показываем три взноса. Четвёртая строка зарезервирована для просрочки. */
export const HOME_ROWS = 3;

export interface ScheduleGroups {
  overdue: Installment[];
  upcoming: Installment[];
  /** Оплаченные — от последнего к первому. */
  paid: Installment[];
  /** Что показать на главной: сначала просроченные, затем предстоящие. */
  home: Installment[];
}

const byDue = (a: Installment, b: Installment) => a.due_date.localeCompare(b.due_date);

export function groupSchedule(installments: readonly Installment[]): ScheduleGroups {
  const overdue = installments.filter((i) => i.status === 'overdue').sort(byDue);
  const upcoming = installments.filter((i) => i.status === 'upcoming').sort(byDue);
  const paid = installments.filter((i) => i.status === 'paid').sort((a, b) => byDue(b, a));
  const home = overdue.length > HOME_ROWS ? overdue.slice(0, 4) : [...overdue, ...upcoming].slice(0, HOME_ROWS);
  return { overdue, upcoming, paid, home };
}

/** Сегодня по Эр-Рияду, `YYYY-MM-DD`. */
export const riyadhToday = (nowMs: number): string => toDate(nowMs + RIYADH_OFFSET).toISOString().slice(0, 10);

/** Дней от сегодняшней даты (Эр-Рияд) до даты взноса: 0 — сегодня, отрицательное — срок прошёл. */
export function daysUntil(dueDate: string, nowMs: number): number {
  return Math.round((toDate(`${dueDate}T00:00:00Z`).getTime() - toDate(`${riyadhToday(nowMs)}T00:00:00Z`).getTime()) / DAY);
}

/** Напоминание действует за три календарных дня до срока и в сам день платежа. */
export function isDueSoon(item: Installment, nowMs: number): boolean {
  if (item.status !== 'upcoming') return false;
  const days = daysUntil(item.due_date, nowMs);
  return days >= 0 && days <= 3 && paymentAmount(item).amount_minor > 0;
}
