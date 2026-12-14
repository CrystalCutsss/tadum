import type { Meta, StoryObj } from '@storybook/react-vite';

import { matrix } from '../../../.storybook/decorators';
import { T } from '../../../.storybook/t';
import { StatusLabel } from './status-label';

const meta = { title: 'shared/ui/StatusLabel', component: StatusLabel, ...matrix } satisfies Meta<typeof StatusLabel>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Completed: Story = {
  args: { tone: 'completed', children: <T k="purchases.stage.completed" /> },
  render: (args) => (
    <div className="bg-card">
      <div className="p-3"><StatusLabel {...args} /></div>
      <div className="bg-muted/50 p-3"><StatusLabel {...args} /></div>
    </div>
  ),
};
