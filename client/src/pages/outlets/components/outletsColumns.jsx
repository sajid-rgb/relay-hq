import React from 'react';
import { Edit2 } from 'lucide-react';

export const getOutletsColumns = ({ isHqAdmin = false, onEdit }) => [
  {
    header: 'ID',
    key: 'id',
    width: '60px',
    render: (item) => <span style={{ color: 'var(--text-muted)' }}>#{item.id}</span>
  },
  {
    header: 'Store Code',
    key: 'code',
    render: (item) => <span className="badge badge-neutral">{item.code}</span>
  },
  {
    header: 'Outlet Name',
    key: 'name',
    render: (item) => <span style={{ fontWeight: '600' }}>{item.name}</span>
  },
  {
    header: 'Physical Address',
    key: 'address',
    render: (item) => item.address || '—'
  },
  {
    header: 'Status',
    align: 'center',
    render: (item) => (
      item.isActive ? (
        <span className="badge badge-success">Active</span>
      ) : (
        <span className="badge badge-danger">Inactive</span>
      )
    )
  },
  ...(isHqAdmin ? [{
    header: 'Actions',
    align: 'right',
    render: (item) => (
      <button
        className="btn btn-secondary btn-sm"
        onClick={() => onEdit && onEdit({ ...item })}
        title="Edit Outlet"
      >
        <Edit2 size={13} /> Edit
      </button>
    )
  }] : [])
];
