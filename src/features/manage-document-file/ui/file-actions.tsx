// Действия с загруженным файлом: скачать (прямая ссылка, без blob: — встроенный браузер WhatsApp),
// заменить (через выбор источника), удалить с подтверждением. Меню «⋯» — одна цель нажатия 44 px вместо трёх мелких.
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

import { FileMenu } from '@/entities/document';
import { track } from '@/shared/analytics';
import { getApi, type DocumentStatus, type FileAsset } from '@/shared/api';
import { toast } from '@/shared/ui';

export interface FileActionsProps {
  documentId: string;
  portalKey: string;
  status: DocumentStatus;
  file: FileAsset;
  /** Можно менять файлы (комплект не отправлен). */
  editable: boolean;
  onReplace: () => void;
}

export function FileActions({ documentId, portalKey, status, file, editable, onReplace }: FileActionsProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  const remove = useMutation({
    mutationFn: async () => (await getApi()).documents.delete(documentId, file.id),
    onSuccess: async () => {
      track('document_file_deleted', { owner: 'client', portal_key: portalKey });
      toast(t('documents.file.deleted'));
      await queryClient.invalidateQueries({ queryKey: ['documents'] });
    },
    onError: () => toast(t('documents.file.delete_failed')),
  });

  const download = async () => {
    try {
      const { url } = await (await getApi()).documents.download(file.id);
      track('document_file_downloaded', { owner: 'client', portal_key: portalKey, status });
      window.open(url, '_blank', 'noopener');
    } catch {
      toast(t('documents.file.download_failed'));
    }
  };

  return <FileMenu name={file.name} editable={editable} onDownload={() => void download()} onReplace={onReplace} onDelete={() => remove.mutate()} />;
}
