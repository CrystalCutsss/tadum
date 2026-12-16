// /s/help — настройки контактов.
import { createFileRoute } from '@tanstack/react-router';

import { HelpScreen } from '../-components/help-screen';

export const Route = createFileRoute('/s/help')({ component: () => <HelpScreen family="supplier" /> });
