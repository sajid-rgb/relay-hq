import React from 'react';
import { Edit3, Trash2 } from 'lucide-react';
import { formatCurrency } from '../../../utils/formatters';

export const getOutletMenuColumns = ({
  isHqAdmin = false,
  isRemoving = false,
  onToggleAvailable,
  onEditOverride,
  onUnassign
}) => [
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
  {
    header: 'Outlet Override',
    key: 'overridePrice',
    align: 'right',
    render: (item) => {
      const hasOverride =
        item.overridePrice !== null &&
        item.overridePrice !== undefined &&
        parseFloat(item.overridePrice) !== parseFloat(item.basePrice);

      return hasOverride ? (
        <span style={{ color: 'var(--primary)', fontWeight: '600' }}>
          {formatCurrency(item.overridePrice)}
        </span>
      ) : (
        <span style={{ color: 'var(--text-muted)' }}>—</span>
      );
    }
  },
  {
    header: 'Selling Price',
    key: 'effectivePrice',
    align: 'right',
    render: (item) => <span style={{ fontWeight: '600' }}>{formatCurrency(item.effectivePrice)}</span>
  },
  {
    header: 'Available',
    align: 'center',
    render: (item) =>
      isHqAdmin ? (
        <input
          type="checkbox"
          checked={item.isAvailable}
          onChange={() => onToggleAvailable && onToggleAvailable(item)}
          style={{ cursor: 'pointer', width: '16px', height: '16px' }}
          title="Toggle Store Availability"
        />
      ) : (
        <span className={`badge ${item.isAvailable ? 'badge-success' : 'badge-neutral'}`}>
          {item.isAvailable ? 'Available' : 'Unavailable'}
        </span>
      )
  },
  {
    header: 'Actions',
    align: 'right',
    render: (item) =>
      isHqAdmin ? (
        <div style={{ display: 'inline-flex', gap: '0.35rem' }}>
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => onEditOverride && onEditOverride(item)}
            title="Override Price"
          >
            <Edit3 size={13} /> Price
          </button>
          <button
            className="btn btn-danger btn-sm"
            onClick={() => onUnassign && onUnassign(item.menuItemId, item.name)}
            disabled={isRemoving}
            title="Unassign from Store"
          >
            <Trash2 size={13} />
          </button>
        </div>
      ) : (
        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Read-only</span>
      )
  }
];
