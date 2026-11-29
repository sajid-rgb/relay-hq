import React from 'react';
import { formatCurrency } from '../../../utils/formatters';

export const getOutletSalesColumns = (navigate) => [
  {
    header: 'Outlet Name',
    key: 'outletName',
    render: (row) => <span style={{ fontWeight: '600' }}>{row.outletName}</span>
  },
  {
    header: 'Store Code',
    key: 'outletCode',
    render: (row) => <span className="badge badge-neutral">{row.outletCode}</span>
  },
  {
    header: 'Completed Orders',
    key: 'totalTransactions',
    align: 'right'
  },
  {
    header: 'Average Check',
    key: 'averageOrderValue',
    align: 'right',
    render: (row) => formatCurrency(row.averageOrderValue)
  },
  {
    header: 'Gross Revenue',
    key: 'totalRevenue',
    align: 'right',
    render: (row) => <span style={{ fontWeight: '600' }}>{formatCurrency(row.totalRevenue)}</span>
  },
  {
    header: 'Actions',
    align: 'center',
    render: (row) => (
      <div style={{ display: 'inline-flex', gap: '0.35rem' }}>
        <button
          className="btn btn-secondary btn-sm"
          onClick={() => navigate(`/pos?outletId=${row.outletId}`)}
        >
          POS
        </button>
        <button
          className="btn btn-secondary btn-sm"
          onClick={() => navigate(`/inventory?outletId=${row.outletId}`)}
        >
          Stock
        </button>
      </div>
    )
  }
];
