import { useQuery } from '@tanstack/react-query';
import { useRef, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';

import { documentFileError } from '@/entities/document';
import { purchaseDocumentQuery, usePurchaseMutation } from '@/entities/purchase';
import { MAX_FILE_SIZE_BYTES } from '@/shared/api';
import { network } from '@/shared/lib';
import { toast } from '@/shared/ui';

function orderFileError(file: File) {
  return file.size ? documentFileError(file) : 'purchases.signed_order_empty';
}

export function useOrderUpload(id: string, onClose: () => void) {
  const { t } = useTranslation();
  const order = useQuery(purchaseDocumentQuery(id, 'po'));
  const upload = usePurchaseMutation(id);
  const card = useRef<HTMLDivElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [issue, setIssue] = useState<ReturnType<typeof orderFileError> | 'purchases.signed_order_required'>(null);

  function pick(files: File[]) {
    const next = files[0];
    if (!next || upload.isPending) return;
    const invalid = orderFileError(next);
    setIssue(invalid);
    setFile(invalid ? null : next);
  }

  function remove() {
    setFile(null);
    setIssue(null);
    card.current?.focus();
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (upload.isPending) return;
    const invalid = file ? orderFileError(file) : issue ?? 'purchases.signed_order_required';
    if (invalid || !file) {
      setIssue(invalid);
      card.current?.focus();
      return;
    }
    if (!network.isOnline()) {
      toast.error(t('upload.error.offline'));
      return;
    }
    try {
      await upload.mutateAsync(file);
      onClose();
      toast.success(t('purchases.upload_success'));
    } catch {
      toast.error(t('purchases.upload_error'));
    }
  }

  return {
    file,
    error: issue ? t(issue, { max_mb: MAX_FILE_SIZE_BYTES / 1048576 }) : null,
    pending: upload.isPending,
    card,
    pick,
    remove,
    submit,
    document: order.data,
    retryDownload: () => void order.refetch(),
    downloadError: order.isError,
  };
}
