export const SUPPLIER_MAX = 80;

export function supplierErrorOf(value: string) {
  const name = value.trim();
  if (!name) return 'home.purchase.supplier_error';
  if (name.length < 2 || name.length > SUPPLIER_MAX) return 'home.purchase.supplier_short';
  return null;
}
