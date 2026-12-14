import type { Meta, StoryObj } from '@storybook/react-vite';

import { matrix } from '../../../.storybook/decorators';
import { T } from '../../../.storybook/t';
import { Bubble, BubbleContent } from './bubble';

const meta = { title: 'shared/ui/Bubble', component: Bubble, ...matrix } satisfies Meta<typeof Bubble>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Destructive: Story = {
  render: () => (
    <Bubble variant="destructive">
      <BubbleContent><T k="home.payments.status.overdue" /></BubbleContent>
    </Bubble>
  ),
};
