import { useId, useRef, useState, type RefObject } from 'react';
import { useTranslation } from 'react-i18next';

import { formatFileSize } from '@/shared/i18n';
import { useIsMobile } from '@/shared/lib';
import { Button, FieldError, Item, ItemActions, ItemContent, ItemDescription, ItemTitle } from '@/shared/ui';
import { downloadDocument } from '../model/download';
import { DirectFileInput } from './direct-file-input';
import { DocumentCard } from './document-card';
import { FileMenu } from './file-menu';
import { SourcePicker } from './source-picker';

interface SingleFileFieldProps {
  ref: RefObject<HTMLDivElement | null>;
  title: string;
  hint: string;
  file: File | null;
  error: string | null;
  pending: boolean;
  primary?: boolean;
  onPick: (files: File[]) => void;
  onRemove: () => void;
}

export function SingleFileField({ ref, title, hint, file, error, pending, primary = false, onPick, onRemove }: SingleFileFieldProps) {
  const { t } = useTranslation();
  const errorId = useId();
  const mobile = useIsMobile();
  const fileInput = useRef<HTMLInputElement>(null);
  const [picker, setPicker] = useState(false);

  function openFilePicker() {
    if (mobile) setPicker(true);
    else fileInput.current?.click();
  }

  return (
    <div
      role="group"
      tabIndex={-1}
      ref={ref}
      aria-invalid={Boolean(error)}
      className="min-w-0 rounded-xl focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-foreground"
      aria-label={title}
      aria-describedby={error ? errorId : undefined}
      onKeyDownCapture={(event) => {
        // События из портала доходят до поля даже до регистрации шторки в Radix.
        if (picker && event.key === 'Escape') setPicker(false);
      }}
    >
      <DocumentCard
        title={title}
        hint={hint}
        hasIssue={Boolean(error)}
        actionRow={
          <Button type="button" disabled={pending} variant={primary && !file ? 'default' : 'secondary'} className="min-h-11" onClick={openFilePicker}>
            {t('documents.row.upload')}
          </Button>
        }
        notices={error && <FieldError id={errorId}>{error}</FieldError>}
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
                  onDownload={() => downloadDocument(file, file.name)}
                  onReplace={openFilePicker}
                  onDelete={onRemove}
                />
              </ItemActions>
            </Item>
          )
        }
      />
      <DirectFileInput ref={fileInput} multiple={false} onPick={onPick} />
      <SourcePicker
        open={picker}
        onOpenChange={setPicker}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          ref.current?.focus();
        }}
        multiple={false}
        title={title}
        hint={hint}
        onPick={onPick}
      />
    </div>
  );
}
