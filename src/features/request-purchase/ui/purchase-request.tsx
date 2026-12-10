import { useId, useRef, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';

import { DirectFileInput, DocumentCard, FileMenu, SourcePicker, documentFileError } from '@/entities/document';
import type { Limit } from '@/entities/limit';
import { track, usedShareBucket } from '@/shared/analytics';
import { MAX_FILE_SIZE_BYTES } from '@/shared/api';
import { formatFileSize } from '@/shared/i18n';
import { network, useIsMobile } from '@/shared/lib';
import {
  Button,
  Field,
  FieldError,
  FieldLabel,
  Input,
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemTitle,
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
  ResponsiveDialogTrigger,
  toast,
} from '@/shared/ui';
import { SUPPLIER_MAX, supplierErrorOf } from '../model/purchase-request';

export interface PurchaseRequestProps {
  limit: Pick<Limit, 'approved' | 'used'>;
  triggerVariant?: 'default' | 'secondary' | 'inverse';
  defaultOpen?: boolean;
}

export function PurchaseRequest({ limit, triggerVariant = 'default', defaultOpen = false }: PurchaseRequestProps) {
  const { t } = useTranslation();
  const id = useId();
  const mobile = useIsMobile();
  const supplierInput = useRef<HTMLInputElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(defaultOpen);
  const [picker, setPicker] = useState(false);
  const [supplier, setSupplier] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<ReturnType<typeof documentFileError>>(null);
  const [attempted, setAttempted] = useState(false);
  const [pending, setPending] = useState(false);
  const supplierError = attempted && supplierErrorOf(supplier);
  const quotationError = fileError ?? (attempted && !file ? 'home.purchase.quotation_required' : null);

  function close() {
    setOpen(false);
    setPicker(false);
    setSupplier('');
    setFile(null);
    setFileError(null);
    setAttempted(false);
  }

  function onOpenChange(next: boolean) {
    if (pending) return;
    if (!next) return close();
    setOpen(true);
    track('purchase_request_opened', { used_share_bucket: usedShareBucket(limit.used, limit.approved) });
  }

  function pick(files: File[]) {
    const next = files[0];
    if (!next) return;
    const error = documentFileError(next);
    setFileError(error);
    if (!error) setFile(next);
  }

  function openFilePicker() {
    if (mobile) setPicker(true);
    else fileInput.current?.click();
  }

  function downloadQuotation(quotation: File) {
    const url = URL.createObjectURL(quotation);
    const link = document.createElement('a');
    link.href = url;
    link.download = quotation.name;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (pending) return;
    setAttempted(true);
    if (supplierErrorOf(supplier)) return supplierInput.current?.focus();
    if (!file) return card.current?.focus();
    setPending(true);
    try {
      // Локальный сценарий прототипа: проверяем доступность файла, данные формы живут только до закрытия.
      await file.arrayBuffer();
      if (!network.isOnline()) {
        toast.error(t('home.purchase.error'));
        return;
      }
      close();
      toast.success(t('home.purchase.success'));
    } catch {
      toast.error(t('home.purchase.error'));
    } finally {
      setPending(false);
    }
  }

  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogTrigger asChild>
        <Button type="button" size="lg" variant={triggerVariant} className="min-h-11">
          {t('home.purchase.cta')}
        </Button>
      </ResponsiveDialogTrigger>
      <ResponsiveDialogContent closeLabel={t('common.close')} aria-describedby={undefined}>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{t('home.purchase.title')}</ResponsiveDialogTitle>
        </ResponsiveDialogHeader>
        <form noValidate onSubmit={(event) => void submit(event)} aria-busy={pending} className="flex flex-col gap-5 p-4 pt-0 md:p-0">
          <Field data-invalid={Boolean(supplierError)}>
            <FieldLabel htmlFor={id}>{t('home.purchase.supplier')}</FieldLabel>
            <Input
              ref={supplierInput}
              id={id}
              size="lg"
              className="rounded-lg"
              required
              dir="auto"
              autoComplete="organization"
              maxLength={SUPPLIER_MAX}
              value={supplier}
              disabled={pending}
              onChange={(e) => setSupplier(e.target.value)}
              aria-invalid={Boolean(supplierError)}
              aria-describedby={supplierError ? id + '-error' : undefined}
            />
            {supplierError && <FieldError id={id + '-error'}>{t(supplierError)}</FieldError>}
          </Field>
          <div
            role="group"
            tabIndex={-1}
            ref={card}
            aria-label={t('home.purchase.quotation')}
            aria-describedby={quotationError ? id + '-quotation-error' : undefined}
          >
            <DocumentCard
              title={t('home.purchase.quotation')}
              hint={t('home.purchase.quotation_hint')}
              hasIssue={Boolean(quotationError)}
              actionRow={
                <Button type="button" disabled={pending} variant={file ? 'secondary' : 'default'} className="min-h-11" onClick={openFilePicker}>
                  {t('documents.row.upload')}
                </Button>
              }
              notices={quotationError && <FieldError id={id + '-quotation-error'}>{t(quotationError, { max_mb: MAX_FILE_SIZE_BYTES / 1048576 })}</FieldError>}
              panel={
                file && (
                  <Item size="sm" className="w-full flex-nowrap rounded-lg border-0 bg-card">
                    <ItemContent className="min-w-0">
                      <ItemTitle className="w-full min-w-0">
                        <bdi className="truncate">{file.name}</bdi>
                      </ItemTitle>
                      <ItemDescription>{formatFileSize(file.size, t)}</ItemDescription>
                    </ItemContent>
                    <ItemActions>
                      <FileMenu
                        side={mobile ? 'top' : 'bottom'}
                        name={file.name}
                        editable
                        disabled={pending}
                        onDownload={() => downloadQuotation(file)}
                        onReplace={openFilePicker}
                        onDelete={() => {
                          setFile(null);
                          setFileError(null);
                          card.current?.focus();
                        }}
                      />
                    </ItemActions>
                  </Item>
                )
              }
            />
            <DirectFileInput ref={fileInput} multiple={false} onPick={pick} />
            <SourcePicker
              open={picker}
              onOpenChange={setPicker}
              multiple={false}
              title={t('home.purchase.quotation')}
              hint={t('home.purchase.quotation_hint')}
              onPick={pick}
            />
          </div>
          <Button type="submit" size="lg" disabled={pending} className="min-h-11 w-full">
            {t('home.purchase.submit')}
          </Button>
        </form>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}
