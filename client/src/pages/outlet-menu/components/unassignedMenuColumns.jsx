import React from 'react';
import { Plus } from 'lucide-react';
import { formatCurrency } from '../../../utils/formatters';

export const getUnassignedMenuColumns = ({ isHqAdmin = false, onAssign }) => [
  {
    header: 'SKU',
    key: 'sku',
    render: (item) => <span style={{ color: 'var(--text-secondary)' }}>{item.sku}</span>
  },
  {
    header: 'Item Name',
    key: 'name',
    render: (item) => <span style={{ fontWeight: '600' }}>{item.name}</span>
  },
  {
    header: 'Category',
    key: 'category',
    render: (item) => <span className="badge badge-neutral">{item.category}</span>
  },
  {
    header: 'Base Price',
    key: 'basePrice',
    align: 'right',
    render: (item) => formatCurrency(item.basePrice)
  },
  ...(isHqAdmin ? [{
    header: 'Action',
    align: 'right',
    render: (item) => (
      <button
        className="btn btn-primary btn-sm"
        onClick={() => onAssign && onAssign(item)}
      >
        <Plus size={13} /> Assign to Store
      </button>
    )
  }] : [])
];
