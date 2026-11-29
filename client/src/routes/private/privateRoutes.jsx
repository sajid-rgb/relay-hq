import React, { lazy } from 'react';
import { PrivateRoute, RoleDefaultRedirect } from './PrivateRoute';

const OverviewPage = lazy(() =>
  import('../../pages/overview/OverviewPage').then((m) => ({ default: m.OverviewPage }))
);
const PosPage = lazy(() =>
  import('../../pages/pos/PosPage').then((m) => ({ default: m.PosPage }))
);
const OutletsPage = lazy(() =>
  import('../../pages/outlets/OutletsPage').then((m) => ({ default: m.OutletsPage }))
);
const MasterCatalogPage = lazy(() =>
  import('../../pages/catalog/MasterCatalogPage').then((m) => ({ default: m.MasterCatalogPage }))
);
const OutletMenuPage = lazy(() =>
  import('../../pages/outlet-menu/OutletMenuPage').then((m) => ({ default: m.OutletMenuPage }))
);
const InventoryPage = lazy(() =>
  import('../../pages/inventory/InventoryPage').then((m) => ({ default: m.InventoryPage }))
);
const OrdersPage = lazy(() =>
  import('../../pages/orders/OrdersPage').then((m) => ({ default: m.OrdersPage }))
);
const ReportsPage = lazy(() =>
  import('../../pages/reports/ReportsPage').then((m) => ({ default: m.ReportsPage }))
);
const StaffPage = lazy(() =>
  import('../../pages/staff/StaffPage').then((m) => ({ default: m.StaffPage }))
);

export const privateRoutes = [
  {
    element: <PrivateRoute />,
    children: [
      { index: true, element: <RoleDefaultRedirect /> },
      { path: 'overview', element: <OverviewPage /> },
      { path: 'pos', element: <PosPage /> },
      { path: 'outlets', element: <OutletsPage /> },
      { path: 'master-catalog', element: <MasterCatalogPage /> },
      { path: 'outlet-menu', element: <OutletMenuPage /> },
      { path: 'inventory', element: <InventoryPage /> },
      { path: 'orders', element: <OrdersPage /> },
      { path: 'reports', element: <ReportsPage /> },
      { path: 'staff', element: <StaffPage /> }
    ]
  }
];

export default privateRoutes;
