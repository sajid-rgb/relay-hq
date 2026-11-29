import React, { useEffect } from 'react';
import { Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Layout } from '../../components';

export const ROLE_ALLOWED_ROUTES = {
  CASHIER: ['/pos', '/orders'],
  OUTLET_MANAGER: ['/pos', '/inventory', '/outlet-menu', '/orders', '/reports'],
  HQ_ADMIN: ['/overview', '/pos', '/outlets', '/master-catalog', '/outlet-menu', '/inventory', '/orders', '/reports', '/staff']
};

export const RoleDefaultRedirect = () => {
  const { user } = useAuth();
  if (user?.role === 'CASHIER') {
    return <Navigate to="/pos" replace />;
  }
  if (user?.role === 'OUTLET_MANAGER') {
    return <Navigate to="/inventory" replace />;
  }
  return <Navigate to="/overview" replace />;
};

export const PrivateRoute = () => {
  const { user, isAuthenticated, loading } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    if (isAuthenticated && user?.role) {
      const allowed = ROLE_ALLOWED_ROUTES[user.role] || [];
      const currentPath = location.pathname;
      if (currentPath !== '/' && !allowed.includes(currentPath)) {
        if (user.role === 'CASHIER') {
          navigate('/pos', { replace: true });
        } else if (user.role === 'OUTLET_MANAGER') {
          navigate('/inventory', { replace: true });
        } else {
          navigate('/overview', { replace: true });
        }
      }
    }
  }, [user?.role, location.pathname, isAuthenticated, navigate]);

  if (loading) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: '#f8fafc',
        color: 'var(--text-muted)',
        fontSize: '0.9rem'
      }}>
        Initializing Relay HQ Session...
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return <Layout />;
};

export default PrivateRoute;
