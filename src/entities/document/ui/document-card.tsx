import { RiFileLine, RiTimeLine } from '@remixicon/react';
import { cn } from 'cn';
import type { ReactNode } from 'react';
import { Icon, Item, ItemActions, ItemContent, ItemDescription, ItemMedia, ItemTitle } from '@/shared/ui';

interface DocumentCardProps {
  title: string;
  hint: ReactNode;
  actionRow?: ReactNode;
  highlighted?: boolean;
  waiting?: boolean;
  hasIssue?: boolean;
  titleExtra?: ReactNode;
  help?: ReactNode;
  notices?: ReactNode;
  panel?: ReactNode;
}

export function DocumentCard({ title, hint, actionRow, highlighted, waiting, hasIssue, titleExtra, help, notices, panel }: DocumentCardProps) {
  return (
    <div className="flex flex-col rounded-xl bg-secondary">
      <div
        className={cn(
          'flex flex-col gap-3 rounded-xl border bg-card p-3 text-card-foreground transition-shadow duration-base ease-standard md:p-4',
          highlighted && 'border-primary ring-2 ring-primary/30',
        )}
      >
        <Item className="flex-nowrap items-center rounded-none border-0 p-0">
          {/* Иконка документа — синяя на бледно-синей подложке, и на телефоне тоже (Кирилл 2026-11-12); есть замечание к документу или
                к его файлу — квадрат и иконка красные (2026-11-11, цвет — 2026-11-12). */}
          <ItemMedia
            variant="icon"
            className={cn(
              'flex size-10 self-center rounded-lg',
              waiting ? 'bg-muted text-foreground' : hasIssue ? 'bg-destructive/10 text-destructive' : 'bg-status-received-muted text-status-received',
            )}
          >
            {/* Комплект отправлен — ждём проверки: часы, чёрные на серой подложке (Кирилл 2026-11-12). */}
            <Icon icon={waiting ? RiTimeLine : RiFileLine} />
          </ItemMedia>
          <ItemContent className="min-w-0 gap-1">
            {/* Заголовок документа крупнее заголовков файлов — блоки в длинном списке не сливаются (Кирилл 2026-11-11). */}
            <ItemTitle className="flex-wrap text-base font-semibold max-sm:w-full max-sm:flex-nowrap max-sm:items-start">
              <span className="min-w-0">{title}</span>
              {titleExtra}
            </ItemTitle>
            <ItemDescription className="line-clamp-none">{hint}</ItemDescription>
          </ItemContent>
          {/* Справа на уровне заголовка: круглая «Help» и, с 640 px, «Upload» (или статус после отправки) — Кирилл 2026-11-12. */}
          {help || actionRow ? (
            <ItemActions className="ms-auto shrink-0 gap-2 self-center max-sm:hidden">
              {help}
              {actionRow ? <span className="hidden sm:inline-flex">{actionRow}</span> : null}
            </ItemActions>
          ) : null}
        </Item>
        {notices}
        {/* Телефон: «Загрузить» — под текстом, по левому краю заголовка, не на всю ширину (Кирилл 2026-11-12). */}
        {actionRow ? <div className="flex ps-13.5 sm:hidden">{actionRow}</div> : null}
      </div>

      {/* Отступ до файлов сверху равен нижнему отступу панели (решение Кирилла 2026-11-10). */}
      {panel ? <div className="flex flex-col items-start gap-3 p-3 md:p-4">{panel}</div> : null}
    </div>
  );
}
