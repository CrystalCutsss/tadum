import { useId, useRef } from 'react';
import { useTranslation } from 'react-i18next';

import { SingleFileField, downloadDocument } from '@/entities/document';
import { purchaseReference } from '@/shared/lib';
import {
  Button,
  FieldError,
  ResponsiveDialog,
  ResponsiveDialogBody,
  ResponsiveDialogContent,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from '@/shared/ui';
import { PurchaseSteps } from '../how-to-buy-block';
import { useOrderUpload } from './use-order-upload';

export function OrderUpload({ id, onClose }: { id: string; onClose: () => void }) {
  const { t } = useTranslation();
  const formId = useId();
  const title = useRef<HTMLHeadingElement>(null);
  const { file, error, pending, card, pick, remove, submit, document, retryDownload, downloadError } = useOrderUpload(id, onClose);
  const reference = purchaseReference(id);

  function download() {
    if (document) downloadDocument(document, `purchase-order-${reference}.pdf`);
  }

  return (
    <ResponsiveDialog open onOpenChange={(open) => {
      if (!open && !pending) onClose();
    }}>
      <ResponsiveDialogContent
        closeLabel={t('common.close')}
        aria-describedby={undefined}
        className="md:flex md:max-h-9/10 md:max-w-lg md:flex-col"
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          title.current?.focus({ preventScroll: true });
        }}
        onEscapeKeyDown={(event) => {
          // При быстром Escape Radix ещё может считать верхним окном форму заказа.
          const dialog = event.target instanceof Element && event.target.closest('[role="dialog"]');
          if (dialog && dialog !== title.current?.closest('[role="dialog"]')) event.preventDefault();
        }}
      >
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle ref={title} tabIndex={-1} className="outline-none">
            {t('purchases.upload_po')}
          </ResponsiveDialogTitle>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody
          onFocus={({ currentTarget, target }) => {
            // Radix зацикливает фокус без прокрутки. Пропускаем порталы меню и выбора файла.
            if (currentTarget.contains(target)) target.scrollIntoView({ block: 'nearest' });
          }}
        >
          <form id={formId} noValidate onSubmit={(event) => void submit(event)} aria-busy={pending} className="flex min-w-0 flex-col gap-5">
            <PurchaseSteps
              compact
              steps={[
                {
                  title: 'purchases.order_download_title',
                  hint: 'purchases.order_download_hint',
                  action: (
                    <>
                      {downloadError && <FieldError>{t('purchases.file_error')}</FieldError>}
                      <Button
                        type="button"
                        variant="secondary"
                        className="mt-2 min-h-11 self-start"
                        disabled={!document && !downloadError}
                        onClick={downloadError ? retryDownload : download}
                      >
                        {t(downloadError ? 'common.retry' : 'purchases.download_order')}
                      </Button>
                    </>
                  ),
                },
                { title: 'purchases.order_upload_title', hint: 'purchases.order_upload_hint' },
              ]}
            />
            <SingleFileField
              ref={card}
              title={t('purchases.signed_order')}
              hint={t('purchases.signed_order_hint')}
              file={file}
              error={error}
              pending={pending}
              onPick={pick}
              onRemove={remove}
            />
          </form>
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter className="pt-0 md:p-0">
          <Button type="submit" form={formId} size="lg" disabled={pending} className="min-h-11 w-full hover:bg-primary hover:shadow-md">
            {t('purchases.upload_po')}
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}
