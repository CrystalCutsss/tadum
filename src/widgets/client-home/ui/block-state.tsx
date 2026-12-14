import { RiInboxLine } from '@remixicon/react';
import { useTranslation } from 'react-i18next';

import { recoverHomePreviewBlock } from '@/shared/lib';
import { Button, Card, Empty, EmptyDescription, EmptyHeader, EmptyMedia, Icon, Skeleton } from '@/shared/ui';

export function BlockState({ block, retry }: { block: 'purchases' | 'payments'; retry?: () => void }) {
  const { t } = useTranslation();
  const title = block === 'purchases' ? t('purchases.title') : t('home.payments.title');
  return (
    <section aria-label={title} aria-busy={!retry} className="flex min-w-0 flex-col gap-3">
      <h2 className="flex min-h-8 items-center font-heading text-xl font-semibold">{title}</h2>
      <Card className={`min-w-0 gap-3 home-list-geometry border border-border p-(--home-list-inset) ring-0 max-md:@xs:px-3 max-md:@md:px-5 ${retry ? 'max-md:py-8' : 'max-md:@xs:py-3 max-md:@md:py-5'}`}>
        {retry ? (
          <Empty className="p-0 sm:min-h-64">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <Icon icon={RiInboxLine} />
              </EmptyMedia>
              <EmptyDescription role="alert">
                {t(block === 'purchases' ? 'purchases.load_error' : 'purchases.payments_error')}
              </EmptyDescription>
            </EmptyHeader>
            <Button variant="secondary" onClick={() => { recoverHomePreviewBlock(block); retry(); }}>
              {t('common.retry')}
            </Button>
          </Empty>
        ) : (
          [0, 1, 2].map((n) => (
            <Skeleton key={n} className="h-16 w-full rounded-xl" />
          ))
        )}
      </Card>
    </section>
  );
}
