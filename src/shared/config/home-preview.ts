/** Каталог витрины загружается только для прямого входа в сценарий. */
export async function resolveHomePreview(item: string, persona: string, legacyCase: string | null) {
  if (!item.startsWith('purchase-') && !item.startsWith('payment-') && !legacyCase) return undefined;
  const { default: cases } = await import('./home-preview-cases.json');
  return cases.find((entry) => entry.id === item)
    ?? cases.find((entry) => entry.persona === persona && entry.mode === legacyCase);
}
