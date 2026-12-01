import type { Meta, StoryObj } from '@storybook/react-vite';
import type { ParseKeys } from 'i18next';
import { useTranslation } from 'react-i18next';
import { expect } from 'storybook/test';

import { matrix } from '../../../.storybook/decorators';
import { T } from '../../../.storybook/t';
import { formatDateShort, formatMoney, type Language } from '../i18n';
import { RiErrorWarningLine } from '@remixicon/react';
import { RiCheckboxCircleFill, RiProgress4Line, RiTimeLine } from './icon/status-icons';
import { Ltr } from './ltr';
import { StatusLabel, type StatusLabelProps } from './status-label';
import { Tile } from './tile';

const meta = { title: 'shared/ui/Tile', component: Tile, ...matrix } satisfies Meta<typeof Tile>;
export default meta;
type Story = StoryObj<typeof meta>;

const TODAY = '2026-11-30T09:00:00Z';

type Row = { due: string; status: ParseKeys; tone: StatusLabelProps['tone']; icon: StatusLabelProps['icon'] };

const ROWS: Row[] = [
  { due: '2026-12-20', status: 'home.payments.status.upcoming', tone: 'pending', icon: RiTimeLine },
  { due: '2026-11-20', status: 'home.payments.status.overdue', tone: 'rejected', icon: RiErrorWarningLine },
  { due: '2026-11-02', status: 'home.purchases.status.approved', tone: 'approved', icon: RiCheckboxCircleFill },
  { due: '2026-10-14', status: 'home.purchases.status.repaying', tone: 'received', icon: RiProgress4Line },
  { due: '2026-09-01', status: 'home.purchases.status.repaid', tone: 'approved', icon: RiCheckboxCircleFill },
];

/** Плитка-кнопка ≈ 176 × 288: дата (вторичный текст), сумма, статус внизу. */
function TileCard({ row }: { row: Row }) {
  const { i18n, t } = useTranslation();
  const lang = i18n.language as Language;
  return (
    <Tile asChild className="h-72 w-44 p-4">
      <button type="button">
        <span className="text-sm font-medium text-on-tile-muted">{formatDateShort(row.due, lang, TODAY)}</span>
        <span className="mt-2 text-2xl font-semibold text-on-tile">
          <Ltr>{formatMoney(12500, lang)}</Ltr>
        </span>
        <StatusLabel tone={row.tone} icon={row.icon} className="mt-auto">
          {t(row.status)}
        </StatusLabel>
      </button>
    </Tile>
  );
}

/**
 * Нейтральная плитка: неактивные платежи и покупки. Светло-серая (в тёмной теме — приглушённый серый), лёгкий
 * бордер, без пятна. Наведение — заливка на ступень темнее, фокус — кольцо пресета. Статус — StatusLabel:
 * цветной текст с иконкой без заливки (заливка бейджа на сером не видна).
 */
export const Default: Story = {
  render: () => (
    <div className="flex flex-wrap gap-3">
      {ROWS.map((row) => (
        <TileCard key={row.status} row={row} />
      ))}
    </div>
  ),
  play: async ({ canvasElement }) => {
    const tiles = canvasElement.querySelectorAll<HTMLElement>('[data-slot="tile"]');
    await expect(tiles).toHaveLength(ROWS.length * 4);
    await expect(tiles[0]!.tagName).toBe('BUTTON');
    await expect(getComputedStyle(tiles[0]!).cursor).toBe('pointer');
    // Светло-серая заливка и лёгкий бордер из @utility tile; светлая и тёмная плитки различаются.
    const light = getComputedStyle(tiles[0]!);
    const dark = getComputedStyle(tiles[ROWS.length * 2]!);
    await expect(light.backgroundColor).not.toBe('rgba(0, 0, 0, 0)');
    await expect(light.borderTopStyle).toBe('solid');
    await expect(light.backgroundColor).not.toBe(dark.backgroundColor);
  },
};

/** Неинтерактивная плитка (div): без наведения. */
export const Static: Story = {
  render: () => (
    <Tile className="w-72 gap-1 p-4">
      <span className="text-sm text-on-tile-muted">
        <T k="home.payments.title" />
      </span>
      <StatusLabel tone="pending" icon={RiTimeLine}>
        <T k="home.payments.status.upcoming" />
      </StatusLabel>
    </Tile>
  ),
};
