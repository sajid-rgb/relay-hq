import React from 'react';
import { Eye, FileDown } from 'lucide-react';
import { formatCurrency, formatDateTime } from '../../../utils/formatters';

export const getOrdersColumns = ({ onViewReceipt, onDownloadInvoice, detailLoading = false }) => [
  {
    header: 'Receipt #',
    key: 'receiptNumber',
    render: (o) => <span style={{ fontWeight: '600' }}>{o.receiptNumber}</span>
  },
  {
    header: 'Date & Time',
    key: 'createdAt',
    render: (o) => (
      <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
        {formatDateTime(o.createdAt)}
      </span>
    )
  },
  {
    header: 'Cashier',
    key: 'cashierName',
    render: (o) => o.cashierName || 'Staff'
  },
  {
    header: 'Items',
    key: 'items',
    align: 'right',
    render: (o) => o.items?.length || o.totalItems || '—'
  },
  {
    header: 'Tax',
    key: 'taxAmount',
    align: 'right',
    render: (o) => <span style={{ color: 'var(--text-secondary)' }}>{formatCurrency(o.taxAmount)}</span>
  },
  {
    header: 'Total',
    key: 'totalAmount',
    align: 'right',
    render: (o) => <span style={{ fontWeight: '600' }}>{formatCurrency(o.totalAmount)}</span>
  },
  {
    header: 'Receipt & Invoice',
    align: 'center',
    render: (o) => (
      <div style={{ display: 'inline-flex', gap: '0.35rem' }}>
        <button
          className="btn btn-secondary btn-sm"
          onClick={() => onViewReceipt && onViewReceipt(o.id)}
          disabled={detailLoading}
          style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}
          title="Inspect receipt details"
        >
          <Eye size={13} /> View
        </button>
        <button
          className="btn btn-secondary btn-sm"
          onClick={() => onDownloadInvoice && onDownloadInvoice(o.id)}
          disabled={detailLoading}
          style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}
          title="Download official PDF Invoice"
        >
          <FileDown size={13} /> PDF
        </button>
      </div>
    )
  }
];
