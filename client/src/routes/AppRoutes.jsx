import React, { Suspense } from 'react';
import { useRoutes, Navigate } from 'react-router-dom';
import { publicRoutes } from './public';
import { privateRoutes } from './private';

export const PageLoader = () => (
  <div style={{
    minHeight: '40vh',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.75rem',
    color: 'var(--text-muted)',
    fontSize: '0.85rem'
  }}>
    <div style={{
      width: '28px',
      height: '28px',
      border: '3px solid var(--border-light, #e2e8f0)',
      borderTopColor: 'var(--primary, #2563eb)',
      borderRadius: '50%',
      animation: 'relay-spin 0.8s linear infinite'
    }} />
    <style>{`
      @keyframes relay-spin {
        to { transform: rotate(360deg); }
      }
    `}</style>
    <span>Loading...</span>
  </div>
);

export const AppRoutes = () => {
  const routes = useRoutes([
    ...publicRoutes,
    ...privateRoutes,
    { path: '*', element: <Navigate to="/" replace /> }
  ]);

  return <Suspense fallback={<PageLoader />}>{routes}</Suspense>;
};

export default AppRoutes;
