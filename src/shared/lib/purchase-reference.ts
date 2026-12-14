/** Тот же номер сделки, что в номере взноса и сообщении об оплате. */
export function purchaseReference(id: string) {
  return id.toUpperCase().replaceAll('_', '-');
}
