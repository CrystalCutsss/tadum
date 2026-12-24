import { purchaseReference, sessionStore, toDate } from '@/shared/lib';

import { riyadhDate } from '../../fixtures/build';
import { DomainError, NotFound } from '../../ports/errors';
import type { UploadFile } from '../../ports/ports';
import { AcceptedMimeSchema, MAX_FILE_SIZE_BYTES, type Deal, type PurchaseDocumentKind } from '../../ports/schemas';

/** Байты реальных загрузок живут только в рамках вкладки; в графе хранится непрозрачный ключ. */
export async function readUpload(file: UploadFile): Promise<string> {
  if (!AcceptedMimeSchema.safeParse(file.type).success || !file.size) throw new DomainError('upload.error.unsupported_type');
  if (file.size > MAX_FILE_SIZE_BYTES) throw new DomainError('upload.error.too_large');
  const bytes = new Uint8Array(await file.arrayBuffer());
  const chunks: string[] = [];
  // Граница кратна трём: блоки base64 можно соединить без промежуточного заполнения.
  const block = 24 * 1024;
  for (let offset = 0; offset < bytes.length; offset += block) {
    chunks.push(btoa(String.fromCharCode(...bytes.subarray(offset, offset + block))));
  }
  return 'data:' + file.type + ';base64,' + chunks.join('');
}

export function storeUpload(encoded: string) {
  const key = crypto.randomUUID();
  sessionStore.set('purchase-file:' + key, encoded);
  return key;
}

const labels = { supplier_quote: 'Supplier quotation', tadum_quote: 'Tadum quotation', po: 'Purchase Order', invoice: 'Tax invoice' };

/** Одностраничный демонстрационный PDF с данными именно этой сделки. */
function sampleDocument(deal: Deal, kind: PurchaseDocumentKind) {
  const date = deal.created_at ? riyadhDate(toDate(deal.created_at).getTime()) : '';
  const lines = ['Tadum - Demo', labels[kind], date, deal.supplier_name ?? '', 'SAR ' + (deal.amount.amount_minor / 100).toFixed(2)];
  if (kind === 'po' && deal.purchase_stage === 'waiting_po') {
    lines.push('Purchase ' + purchaseReference(deal.id), '', '', 'Signature ____________________     Date ______________');
  }
  const stream =
    'BT /F1 14 Tf 50 760 Td 24 TL ' + lines.map((line) => '(' + line.replace(/[^a-zA-Z0-9 ._-]/g, ' ') + ') Tj T*').join(' ') + ' ET';
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Count 1 /Kids [3 0 R] >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    '<< /Length ' + stream.length + ' >>\nstream\n' + stream + '\nendstream',
  ];
  let pdf = '%PDF-1.4\n';
  const offsets = objects.map((object, i) => {
    const offset = pdf.length;
    pdf += i + 1 + ' 0 obj\n' + object + '\nendobj\n';
    return offset.toString().padStart(10, '0') + ' 00000 n \n';
  });
  const start = pdf.length;
  pdf += 'xref\n0 6\n0000000000 65535 f \n' + offsets.join('') + 'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n' + start + '\n%%EOF';
  return new Blob([pdf], { type: 'application/pdf' });
}

export function purchaseDocument(deal: Deal, kind: PurchaseDocumentKind) {
  // До загрузки выдаём бланк, не добавляя его в список подписанных документов сделки.
  if (kind === 'po' && deal.purchase_stage === 'waiting_po') return sampleDocument(deal, kind);
  const document = deal.documents?.find((item) => item.kind === kind);
  if (!document) throw new NotFound('document');
  if (!document.file_key) return sampleDocument(deal, kind);
  const data = sessionStore.get('purchase-file:' + document.file_key);
  if (!data) throw new NotFound('document');
  const [header, encoded] = data.split(',');
  const type = header?.slice(5).split(';')[0];
  if (!encoded || !type || !AcceptedMimeSchema.safeParse(type).success) throw new NotFound('document');
  return new Blob([Uint8Array.from(atob(encoded), (char) => char.charCodeAt(0))], { type });
}
