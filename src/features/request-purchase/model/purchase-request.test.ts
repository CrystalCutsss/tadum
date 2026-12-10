import { describe, expect, it } from 'vitest';
import { supplierErrorOf } from './purchase-request';

describe('supplierErrorOf', () => {
  it.each(['', '   '])('пустое имя %j', (name) => expect(supplierErrorOf(name)).toBe('home.purchase.supplier_error'));
  it.each([' A ', 'x'.repeat(81)])('недопустимая длина %j', (name) => expect(supplierErrorOf(name)).toBe('home.purchase.supplier_short'));
  it.each([' Al Noor ', 'ab', 'x'.repeat(80)])('допустимое имя %j', (name) => expect(supplierErrorOf(name)).toBeNull());
});
