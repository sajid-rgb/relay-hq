import React from 'react';
import { formatCurrency } from '../../../utils/formatters';

export const topItemsColumns = [
  {
    header: 'Rank',
    key: 'rank',
    width: '65px',
    render: (_, index) => (
      <span
        className={`badge ${index === 0 ? 'badge-primary' : 'badge-neutral'}`}
        style={{ fontWeight: '600' }}
      >
        #{index + 1}
      </span>
    )
  },
  {
    header: 'Item Name',
    key: 'name',
    render: (item) => (
      <span style={{ fontWeight: '600', color: 'var(--text-primary)' }}>
        {item.name || item.itemName || item.menuItemName || item.menu_item_name || 'Item'}
      </span>
    )
  },
  {
    header: 'Units Sold',
    key: 'totalSold',
    align: 'right',
    render: (item) => {
      const sold = item.totalQuantitySold ?? item.totalSold ?? item.total_sold ?? item.quantity ?? 0;
      return <span style={{ fontWeight: '600' }}>{sold}</span>;
    }
  },
  {
    header: 'Total Revenue',
    key: 'totalRevenue',
    align: 'right',
    render: (item) => {
      const rev = item.totalRevenueGenerated ?? item.totalRevenue ?? item.total_revenue ?? item.revenue ?? 0;
      return <span style={{ fontWeight: '600', color: 'var(--primary)' }}>{formatCurrency(rev)}</span>;
    }
  }
];
