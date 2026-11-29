import React from 'react';
import { Shield, Store } from 'lucide-react';
import { formatDate } from '../../../utils/formatters';

export const getStaffColumns = (outlets = []) => [
  {
    header: 'Name',
    key: 'name',
    render: (u) => (
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
        <div style={{
          width: '28px',
          height: '28px',
          borderRadius: 'var(--radius-sm)',
          background: 'var(--bg-subtle)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '0.8rem',
          fontWeight: '600',
          color: 'var(--primary)'
        }}>
          {(u.name || 'U').charAt(0).toUpperCase()}
        </div>
        <span style={{ fontWeight: '600' }}>{u.name}</span>
      </div>
    )
  },
  {
    header: 'Email',
    key: 'email',
    render: (u) => <span style={{ color: 'var(--text-secondary)' }}>{u.email}</span>
  },
  {
    header: 'Role',
    key: 'role',
    render: (u) => (
      u.role === 'HQ_ADMIN' ? (
        <span className="badge badge-primary" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
          <Shield size={12} /> HQ Admin
        </span>
      ) : u.role === 'OUTLET_MANAGER' ? (
        <span className="badge badge-neutral" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
          <Store size={12} /> Store Manager
        </span>
      ) : (
        <span className="badge badge-neutral">Cashier</span>
      )
    )
  },
  {
    header: 'Assigned Store',
    key: 'outletId',
    render: (u) => {
      const assignedOutlet = outlets.find((o) => o.id === u.outletId);
      return u.role === 'HQ_ADMIN' ? (
        <span style={{ color: 'var(--text-muted)' }}>All Outlets (HQ)</span>
      ) : (
        assignedOutlet ? `${assignedOutlet.name} (${assignedOutlet.code})` : (u.outletId ? `Outlet #${u.outletId}` : '—')
      );
    }
  },
  {
    header: 'Joined',
    key: 'createdAt',
    render: (u) => (
      <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
        {formatDate(u.createdAt)}
      </span>
    )
  }
];
