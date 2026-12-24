import { useRef, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';

import { SingleFileField, documentFileError } from '@/entities/document';
import type { Limit } from '@/entities/limit';
import { usePurchaseMutation } from '@/entities/purchase';
import { track, usedShareBucket } from '@/shared/analytics';
import { MAX_FILE_SIZE_BYTES } from '@/shared/api';
import { network } from '@/shared/lib';
import {
  Button,
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
  ResponsiveDialogTrigger,
  toast,
} from '@/shared/ui';

export interface PurchaseRequestProps {
  limit: Pick<Limit, 'approved' | 'used'>;
  triggerVariant?: 'default' | 'secondary' | 'inverse';
  defaultOpen?: boolean;
}

export function PurchaseRequest({ limit, triggerVariant = 'default', defaultOpen = false }: PurchaseRequestProps) {
  const { t } = useTranslation();
  const create = usePurchaseMutation();
  const card = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(defaultOpen);
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<ReturnType<typeof documentFileError>>(null);
  const [attempted, setAttempted] = useState(false);
  const [pending, setPending] = useState(false);
  const quotationError = fileError ?? (attempted && !file ? 'home.purchase.quotation_required' : null);

  function close() {
    setOpen(false);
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

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (pending) return;
    setAttempted(true);
    if (!file) return card.current?.focus();
    setPending(true);
    try {
      if (!network.isOnline()) {
        toast.error(t('home.purchase.error'));
        return;
      }
      await create.mutateAsync(file);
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
      <ResponsiveDialogContent closeLabel={t('common.close')}>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{t('home.purchase.title')}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            {t('home.how_to_buy.send.title')}. {t('home.how_to_buy.send.hint')}.
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <form noValidate onSubmit={(event) => void submit(event)} aria-busy={pending} className="flex flex-col gap-5 p-4 pt-0 md:p-0">
          <SingleFileField
            ref={card}
            title={t('home.purchase.quotation')}
            hint={t('home.purchase.quotation_hint')}
            file={file}
            error={quotationError && t(quotationError, { max_mb: MAX_FILE_SIZE_BYTES / 1048576 })}
            pending={pending}
            primary
            onPick={pick}
            onRemove={() => {
              setFile(null);
              setFileError(null);
              card.current?.focus();
            }}
          />
          <Button type="submit" size="lg" disabled={pending} className="min-h-11 w-full">
            {t('home.purchase.submit')}
          </Button>
        </form>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}
