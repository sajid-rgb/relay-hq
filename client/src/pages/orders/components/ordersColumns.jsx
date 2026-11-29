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
    header: 'Items',
    key: 'items',
    render: (o) => {
      const itemsList = o.items || [];
      if (!itemsList.length) return <span style={{ color: 'var(--text-muted)' }}>—</span>;
      const firstItem = itemsList[0];
      const firstName = firstItem.itemName || firstItem.name || 'Item';
      const count = itemsList.length;
      return (
        <span title={itemsList.map((it) => `${it.itemName || it.name} (x${it.quantity})`).join(', ')}>
          {firstName} (x{firstItem.quantity}){count > 1 ? ` +${count - 1} more...` : ''}
        </span>
      );
    }
  },
  {
    header: 'Tax',
    key: 'taxAmount',
    align: 'right',
    render: (o) => (
      <span style={{ color: 'var(--text-secondary)' }}>
        {formatCurrency(o.taxAmount ?? o.tax ?? 0)}
      </span>
    )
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
