// Слайдер лимитов (D-105): два лимита — точки, стрелки (≥ 768 px), открывается на последнем; один лимит — без слайдера.
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import { tr } from '../../../../.storybook/story-helpers';
import { now } from '@/shared/lib';

import { LimitCarousel } from './limit-carousel';
import { LimitOverview } from './limit-overview';

const sar = (amount: number) => ({ amount_minor: amount * 100, currency: 'SAR' as const });
const limit = (approved: number, used: number) => ({ status: 'active' as const, approved: sar(approved), used: sar(used), available: sar(approved - used) });
const slides = [
  { key: 'l1', node: <LimitOverview limit={limit(150_000, 20_000)} company="Nakheel" updatedAt={now()} caption="Application from 30 August 2026" /> },
  { key: 'l2', node: <LimitOverview limit={limit(100_000, 45_000)} company="Nakheel" updatedAt={now()} caption="Application from 30 October 2026" /> },
];

const meta = { title: 'widgets/ApplicationStage/LimitCarousel', component: LimitCarousel, args: { slides, onActiveChange: () => undefined } } satisfies Meta<typeof LimitCarousel>;
export default meta;
type Story = StoryObj<typeof meta>;

export const TwoLimits: Story = {
  name: 'Два лимита — открыт последний, точки переключают',
  args: { initialIndex: 1 },
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    const dots = c.getAllByRole('button', { name: new RegExp(`${tr('home.limit.position', { position: 1, total: 2 })}|${tr('home.limit.position', { position: 2, total: 2 })}`) });
    await expect(dots).toHaveLength(2);
    await expect(dots[1]).toHaveAttribute('aria-current', 'true');
    await userEvent.click(dots[0]!);
    await waitFor(() => expect(dots[0]).toHaveAttribute('aria-current', 'true'));
  },
};

export const OneLimit: Story = {
  name: 'Один лимит — без точек и стрелок',
  args: { slides: slides.slice(0, 1) },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).queryByRole('region')).toBeNull();
  },
};
