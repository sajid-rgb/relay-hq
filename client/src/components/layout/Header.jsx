import React from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Store, ShieldCheck, Menu, LogOut } from 'lucide-react';

const PAGE_TITLES = {
  '/overview': { title: 'Dashboard', subtitle: 'Overview & Key Metrics' },
  '/pos': { title: 'Point of Sale (POS)', subtitle: 'Checkout Terminal' },
  '/outlets': { title: 'Outlets Directory', subtitle: 'Manage Store Locations' },
  '/master-catalog': { title: 'Master Catalog', subtitle: 'Central Menu & Base Pricing' },
  '/outlet-menu': { title: 'Outlet Menus', subtitle: 'Store Menus & Price Overrides' },
  '/inventory': { title: 'Inventory Management', subtitle: 'Stock Levels & Restocking' },
  '/orders': { title: 'Orders & Receipts', subtitle: 'Transaction History' },
  '/reports': { title: 'Reports & Analytics', subtitle: 'Sales & Revenue Performance' },
  '/staff': { title: 'Staff Management', subtitle: 'User Accounts & Roles' }
};

export const Header = ({ onToggleSidebar }) => {
  const { user, logout } = useAuth();
  const location = useLocation();

  const currentMeta = PAGE_TITLES[location.pathname] || {
    title: 'Relay HQ',
    subtitle: 'Store Operations'
  };

  return (
    <header className="top-bar">
      <div className="top-bar-left">
        <button
          type="button"
          onClick={onToggleSidebar}
          className="header-toggle-btn"
          title="Toggle Navigation Sidebar"
        >
          <Menu size={18} />
        </button>

        <div className="top-bar-page-meta">
          <h1 className="top-bar-page-title">{currentMeta.title}</h1>
          <span className="top-bar-page-subtitle">{currentMeta.subtitle}</span>
        </div>
      </div>

      <div className="top-bar-right">
        {user && (
          <div className="top-bar-user-section">
            <div className="top-bar-user-badge">
              {user.role === 'HQ_ADMIN' ? (
                <span className="badge badge-primary" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                  <ShieldCheck size={13} /> HQ Admin
                </span>
              ) : (
                <span className="badge badge-neutral" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                  <Store size={13} /> Outlet #{user.outletId}
                </span>
              )}
            </div>

            <div className="top-bar-user-meta">
              <span className="top-bar-user-name">{user.name}</span>
              <span className="top-bar-user-email">{user.email}</span>
            </div>

            <button
              onClick={logout}
              className="btn btn-secondary btn-sm"
              title="Sign Out"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
            >
              <LogOut size={13} />
              <span>Sign Out</span>
            </button>
          </div>
        )}
      </div>
    </header>
  );
};
