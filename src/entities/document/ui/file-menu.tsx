import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  Icon,
  RiDeleteBinLine,
  RiDownloadLine,
  RiMore2Line,
  RiRefreshLine,
} from '@/shared/ui';

interface FileMenuProps {
  name: string;
  editable: boolean;
  disabled?: boolean;
  side?: 'top' | 'bottom';
  onDownload: () => void;
  onReplace: () => void;
  onDelete: () => void;
}

export function FileMenu({ name, editable, disabled, side = 'bottom', onDownload, onReplace, onDelete }: FileMenuProps) {
  const { t } = useTranslation();
  const [confirm, setConfirm] = useState(false);

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            disabled={disabled}
            variant="ghost"
            size="icon"
            className="min-h-11 min-w-11"
            aria-label={t('documents.file.actions', { name })}
          >
            <Icon icon={RiMore2Line} />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" side={side}>
          <DropdownMenuItem onSelect={onDownload}>
            <Icon icon={RiDownloadLine} />
            {t('documents.file.download')}
          </DropdownMenuItem>
          {editable ? (
            <>
              <DropdownMenuItem onSelect={onReplace}>
                <Icon icon={RiRefreshLine} />
                {t('documents.file.replace')}
              </DropdownMenuItem>
              <DropdownMenuItem variant="destructive" onSelect={() => setConfirm(true)}>
                <Icon icon={RiDeleteBinLine} />
                {t('documents.file.delete')}
              </DropdownMenuItem>
            </>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>

      <AlertDialog open={confirm} onOpenChange={setConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('documents.file.delete_title')}</AlertDialogTitle>
            <AlertDialogDescription>
              <bdi>{name}</bdi>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={onDelete}>
              {t('documents.file.delete')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
