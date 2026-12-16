// /c/help — настройки контактов.
import { createFileRoute } from '@tanstack/react-router';

import { HelpScreen } from '../-components/help-screen';

export const Route = createFileRoute('/c/help')({ component: () => <HelpScreen family="client" /> });
