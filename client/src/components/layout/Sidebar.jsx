import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  LayoutDashboard,
  ShoppingCart,
  Store,
  BookOpen,
  Boxes,
  Receipt,
  BarChart3,
  Users,
  Layers,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
  LogOut
} from 'lucide-react';

export const Sidebar = ({ collapsed, onToggleCollapse }) => {
  const { user, isHqAdmin, isManager, isCashier, logout } = useAuth();

  const getNavSections = () => {
    if (isCashier) {
      return [
        {
          title: 'Operations',
          items: [
            { to: '/pos', label: 'POS Terminal', icon: ShoppingCart },
            { to: '/orders', label: 'Orders & Receipts', icon: Receipt }
          ]
        }
      ];
    }

    if (isManager) {
      return [
        {
          title: 'Store Operations',
          items: [
            { to: '/pos', label: 'POS Terminal', icon: ShoppingCart },
            { to: '/orders', label: 'Orders', icon: Receipt },
            { to: '/inventory', label: 'Inventory', icon: Boxes },
            { to: '/outlet-menu', label: 'Store Menu', icon: Layers },
            { to: '/reports', label: 'Reports', icon: BarChart3 }
          ]
        }
      ];
    }

    return [
      {
        title: 'Main',
        items: [
          { to: '/overview', label: 'Dashboard', icon: LayoutDashboard },
          { to: '/pos', label: 'POS Terminal', icon: ShoppingCart },
          { to: '/orders', label: 'Orders', icon: Receipt }
        ]
      },
      {
        title: 'Catalog & Stock',
        items: [
          { to: '/outlets', label: 'Outlets', icon: Store },
          { to: '/master-catalog', label: 'Master Catalog', icon: BookOpen },
          { to: '/outlet-menu', label: 'Outlet Menus', icon: Layers },
          { to: '/inventory', label: 'Inventory', icon: Boxes }
        ]
      },
      {
        title: 'Administration',
        items: [
          { to: '/reports', label: 'Reports & Analytics', icon: BarChart3 },
          { to: '/staff', label: 'Staff & Roles', icon: Users }
        ]
      }
    ];
  };

  const sections = getNavSections();

  return (
    <aside className={`app-sidebar ${collapsed ? 'collapsed' : ''}`}>
      {/* Brand Header */}
      <div className="sidebar-header">
        <div className="sidebar-brand">
          <div className="sidebar-logo">
            <Store size={18} />
          </div>
          {!collapsed && (
            <div className="sidebar-title-group">
              <span className="sidebar-brand-title">Relay HQ</span>
              <span className="sidebar-brand-subtitle">Store Management</span>
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={onToggleCollapse}
          className="sidebar-collapse-btn"
          title={collapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
          aria-label={collapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
        >
          {collapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
        </button>
      </div>

      {/* Role Scope Pill */}
      {!collapsed && user && (
        <div style={{
          padding: '0.65rem 0.85rem',
          borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
          background: 'rgba(0, 0, 0, 0.15)'
        }}>
          {isHqAdmin ? (
            <span style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
              fontSize: '13px',
              color: '#93c5fd',
              fontWeight: '500'
            }}>
              <ShieldCheck size={14} />
              <span>HQ Admin (All Outlets)</span>
            </span>
          ) : (
            <span style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
              fontSize: '13px',
              color: '#86efac',
              fontWeight: '500'
            }}>
              <Store size={14} />
              <span>Outlet #{user.outletId}</span>
            </span>
          )}
        </div>
      )}

      {/* Navigation Links */}
      <nav className="sidebar-nav">
        {sections.map((section, idx) => (
          <div key={idx} className="sidebar-section">
            {!collapsed && <div className="sidebar-section-title">{section.title}</div>}
            <div className="sidebar-section-items">
              {section.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
                    title={collapsed ? item.label : undefined}
                  >
                    <Icon size={17} className="sidebar-link-icon" />
                    {!collapsed && <span className="sidebar-link-label">{item.label}</span>}
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Footer / User Profile */}
      <div className="sidebar-footer">
        <div className="sidebar-user">
          <div className="sidebar-user-avatar">
            {user?.name ? user.name.charAt(0).toUpperCase() : 'U'}
          </div>
          {!collapsed && (
            <div className="sidebar-user-info">
              <div className="sidebar-user-name">{user?.name}</div>
              <div className="sidebar-user-role">{user?.role?.replace('_', ' ')}</div>
            </div>
          )}
        </div>
        <button
          onClick={logout}
          className="sidebar-logout-btn"
          title="Sign Out"
          aria-label="Sign Out"
        >
          <LogOut size={14} />
        </button>
      </div>
    </aside>
  );
};
