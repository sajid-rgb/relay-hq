import React, { lazy } from 'react';
import { PublicRoute } from './PublicRoute';

const LoginPage = lazy(() =>
  import('../../pages/auth/LoginPage').then((m) => ({ default: m.LoginPage }))
);

export const publicRoutes = [
  {
    element: <PublicRoute />,
    children: [
      { path: 'login', element: <LoginPage /> }
    ]
  }
];

export default publicRoutes;
