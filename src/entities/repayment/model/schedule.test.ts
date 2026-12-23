// График платежей: порядок и отбор для главной (D-102), дни до взноса по Эр-Рияду.
import { describe, expect, it } from 'vitest';

import type { Installment } from '@/shared/api';

import { daysUntil, groupSchedule, isDueSoon, overdueTotal, paymentAmount, riyadhToday } from './schedule';

const item = (id: string, due_date: string, status: Installment['status']): Installment => ({
  id,
  deal_id: 'd1',
  reference: id,
  supplier_name: 'Al Noor',
  due_date,
  amount: { amount_minor: 1_000_000, currency: 'SAR' },
  status,
});

describe('groupSchedule', () => {
  const schedule = [
    item('p1', '2026-09-01', 'paid'),
    item('u3', '2027-02-01', 'upcoming'),
    item('o2', '2026-11-20', 'overdue'),
    item('u1', '2026-12-01', 'upcoming'),
    item('o1', '2026-10-20', 'overdue'),
    item('u2', '2027-01-01', 'upcoming'),
    item('p2', '2026-10-01', 'paid'),
  ];
  const g = groupSchedule(schedule);
  it('на главной — сначала просроченные (по сроку), затем ближайшие предстоящие, всего три', () => {
    expect(g.home.map((i) => i.id)).toEqual(['o1', 'o2', 'u1']);
  });
  it('оплаченные — от последнего к первому', () => expect(g.paid.map((i) => i.id)).toEqual(['p2', 'p1']));
  it('предстоящие — по сроку', () => expect(g.upcoming.map((i) => i.id)).toEqual(['u1', 'u2', 'u3']));
  it('пустой график', () => expect(groupSchedule([])).toEqual({ overdue: [], upcoming: [], paid: [], home: [] }));
});

describe('частичная оплата', () => {
  const installment = item('o', '2026-10-01', 'overdue');
  const transactions = [100_050, 50_025].map((amount_minor) => ({
    date: '2026-10-02', amount: { amount_minor, currency: 'SAR' as const },
  }));

  it('вычитает все зачисления без округления и не меняет исходную сумму', () => {
    const partial = { ...installment, transactions };
    expect(paymentAmount(partial).amount_minor).toBe(849_925);
    expect(paymentAmount({ ...partial, status: 'upcoming' }).amount_minor).toBe(849_925);
    expect(paymentAmount({ ...partial, status: 'paid' }).amount_minor).toBe(1_000_000);
    expect(paymentAmount(installment).amount_minor).toBe(1_000_000);
    expect(paymentAmount({ ...installment, transactions: [] })).toEqual(installment.amount);
  });

  it('не показывает отрицательный остаток при переплате', () => {
    expect(paymentAmount({ ...installment, amount: { currency: 'SAR', amount_minor: 10 }, transactions }).amount_minor).toBe(0);
  });

  it('показывает четыре просрочки, считает все пять и исключает оплаченные и предстоящие', () => {
    const items = [
      ...Array.from({ length: 5 }, (_, i) => ({ ...installment, id: String(i), transactions })),
      item('p', '2026-09-01', 'paid'), item('u', '2026-12-01', 'upcoming'),
    ];
    expect(groupSchedule(items).home.map((i) => i.id)).toEqual(['0', '1', '2', '3']);
    expect(overdueTotal(items)).toEqual({ currency: 'SAR', amount_minor: 4_249_625 });
  });
});

describe('isDueSoon', () => {
  const payment = item('u', '2027-01-02', 'upcoming');
  const partial = { ...payment, transactions: [{ date: '2026-12-28', amount: { amount_minor: 150_000, currency: 'SAR' as const } }] };

  it.each([
    ['2026-12-29T20:59:59Z', false],
    ['2026-12-29T21:00:00Z', true],
    ['2026-12-31T12:00:00Z', true],
    ['2027-01-01T12:00:00Z', true],
    ['2027-01-02T20:59:59Z', true],
    ['2027-01-02T21:00:00Z', false],
  ] as const)('границы календарных дней в Эр-Рияде, в том числе при частичной оплате (%s)', (time, expected) => {
    expect(isDueSoon(payment, Date.parse(time))).toBe(expected);
    expect(isDueSoon(partial, Date.parse(time))).toBe(expected);
  });

  it('исключает просрочку, оплаченный взнос и нулевой остаток независимо от даты', () => {
    const now = Date.parse('2027-01-01T12:00:00Z');
    expect(isDueSoon({ ...partial, status: 'overdue' }, now)).toBe(false);
    expect(isDueSoon({ ...payment, status: 'paid' }, now)).toBe(false);
    expect(isDueSoon({ ...partial, amount: partial.transactions[0]!.amount }, now)).toBe(false);
  });
});

describe('daysUntil', () => {
  // 2026-11-27 22:30 UTC — в Эр-Рияде уже 28 ноября.
  const now = Date.parse('2026-11-27T22:30:00Z');
  it('сегодня по Эр-Рияду', () => expect(riyadhToday(now)).toBe('2026-11-28'));
  it.each([
    ['2026-11-28', 0],
    ['2026-12-01', 3],
    ['2026-11-23', -5],
  ])('%s → %d', (due, days) => expect(daysUntil(due, now)).toBe(days));
});
