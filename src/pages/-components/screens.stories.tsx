// Служебные экраны и настройки (SC-10) × AR/EN × light/dark.
import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { expect, userEvent, within } from 'storybook/test';

import { tr } from '../../../.storybook/story-helpers';
import { matrix, withRouter, withTheme } from '../../../.storybook/decorators';

import { SettingsForm } from './help-screen';
import { NotFoundScreen } from './not-found-screen';
import { SessionExpiredScreen } from './session-expired-screen';

function SettingsExample() {
  const [values, save] = useState({ name: 'Faisal', phones: ['+966 50 000 0001'], email: 'faisal@example.com', socials: ['@riyadh', '@store'] });
  return <SettingsForm initial={values} businessName="Riyadh Store" save={save} />;
}

const meta = { title: 'pages/Screens', component: SettingsExample, decorators: [withRouter('/c/help'), withTheme] } satisfies Meta<typeof SettingsExample>;
export default meta;
type Story = StoryObj<typeof meta>;

export const SettingsMatrix: Story = { name: 'Настройки × AR/EN × light/dark', ...matrix };

export const Settings: Story = {
  name: 'Настройки — добавление номера и сохранение',
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const save = { name: tr('settings.save') };
    await expect(canvas.getByLabelText(tr('settings.businessName'))).toHaveAttribute('readonly');
    await expect(canvas.queryByRole('button', save)).not.toBeInTheDocument();
    await userEvent.click(canvas.getByRole('button', { name: tr('settings.addPhone') }));
    const phone = canvas.getByRole('textbox', { name: tr('settings.phone') + ' 2' });
    await expect(phone).toHaveFocus();
    await userEvent.type(phone, '050');
    await userEvent.click(canvas.getByRole('button', save));
    await expect(phone).toHaveFocus();
    await expect(phone).toHaveAccessibleDescription(tr('settings.invalidPhone'));
    await userEvent.type(phone, '0000002');
    await userEvent.click(canvas.getByRole('button', save));
    await expect(phone).toHaveValue('0500000002');
    await expect(canvas.queryByRole('button', save)).not.toBeInTheDocument();
  },
};

export const SessionExpired: Story = { name: 'auth.expired × AR/EN × light/dark', ...matrix, render: () => <SessionExpiredScreen /> };
export const NotFound: Story = { name: 'system.404 × AR/EN × light/dark', ...matrix, render: () => <NotFoundScreen /> };
