import React from 'react';
import { formatCurrency } from '../../../utils/formatters';

export const masterCatalogColumns = [
  {
    header: 'SKU',
    key: 'sku',
    render: (item) => <span style={{ color: 'var(--text-secondary)', fontWeight: '500' }}>{item.sku}</span>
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
    header: 'Description',
    key: 'description',
    render: (item) => <span style={{ color: 'var(--text-secondary)' }}>{item.description || '—'}</span>
  },
  {
    header: 'Base Price',
    key: 'basePrice',
    align: 'right',
    render: (item) => <span style={{ fontWeight: '600' }}>{formatCurrency(item.basePrice)}</span>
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
  }
];
