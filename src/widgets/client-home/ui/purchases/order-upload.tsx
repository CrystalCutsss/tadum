import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { documentFileError } from '@/entities/document';
import { usePurchaseMutation } from '@/entities/purchase';
import { MAX_FILE_SIZE_BYTES } from '@/shared/api';
import { Button, toast } from '@/shared/ui';

export function OrderUpload({ id }: { id: string }) {
  const { t } = useTranslation();
  const input = useRef<HTMLInputElement>(null);
  const mutation = usePurchaseMutation(id);
  const [error, setError] = useState('');
  async function upload(file?: File) {
    if (!file) return;
    const invalid = documentFileError(file);
    if (invalid) return setError(t(invalid, { max_mb: MAX_FILE_SIZE_BYTES / 1048576 }));
    setError('');
    try {
      await mutation.mutateAsync(file);
      toast.success(t('purchases.upload_success'));
    } catch {
      setError(t('purchases.upload_error'));
    }
  }
  return (
    <div className="flex flex-col items-start gap-2">
      <input
        hidden
        ref={input}
        onClick={(event) => event.stopPropagation()}
        type="file"
        accept="application/pdf,image/jpeg,image/png"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          void upload(file);
        }}
      />
      <Button
        size="sm"
        className="h-auto max-w-full whitespace-normal py-1.5"
        disabled={mutation.isPending}
        onClick={(event) => {
          event.stopPropagation();
          input.current?.click();
        }}
      >
        {t('purchases.upload_po')}
      </Button>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
