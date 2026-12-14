// Кабинет клиента /c/*: есть сессия и клиентская роль (01-cabinet-structure.md §1). Ошибка данных маршрута — карточка внутри оболочки (SC-10 §1.8).
import { Navigate, Outlet, createFileRoute, useLocation } from '@tanstack/react-router';

import { useQuery } from '@tanstack/react-query';
import { repaymentScheduleQuery } from '@/entities/repayment';
import { applicationQuery } from '@/entities/application';
import { useStatusPolling } from '@/shared/api';
import { decideCabinet, familyMemory, loadSessionState } from '@/entities/session';
import { setAnalyticsContext } from '@/shared/analytics';

import { CabinetLayout, CabinetRouteError } from '../-components/cabinet-layout';
import { enforce } from '../-guard';

export const Route = createFileRoute('/c')({
  beforeLoad: async ({ context, location }) => {
    enforce(decideCabinet(await loadSessionState(context.queryClient), location.href, familyMemory.last()));
    // dual: активная семья переключается на семью маршрута (диплинк из WhatsApp работает без лишних экранов).
    familyMemory.remember('client');
    setAnalyticsContext({ role: 'client' });
  },
  component: ClientLayout,
  errorComponent: () => <CabinetRouteError family="client" />,
});

function ClientLayout() {
  const application = useStatusPolling(applicationQuery);
  const path = useLocation({ select: (location) => location.pathname });
  if (application.data?.account_blocked) {
    if (!path.endsWith('/c/home')) return <Navigate to="/c/home" replace />;
    return <BlockedClientLayout />;
  }
  return (
    <CabinetLayout family="client">
      <Outlet />
    </CabinetLayout>
  );
}

function BlockedClientLayout() {
  const schedule = useQuery(repaymentScheduleQuery);
  if (!schedule.data?.installments.some((item) => item.status === 'overdue')) return <Outlet />;
  return <CabinetLayout family="client" homeOnly><Outlet /></CabinetLayout>;
}
