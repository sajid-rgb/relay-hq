import React from 'react';

export const getInventoryColumns = ({ onOpenRestock }) => [
  {
    header: 'SKU',
    key: 'sku',
    render: (item) => <span style={{ color: 'var(--text-secondary)' }}>{item.sku}</span>
  },
  {
    header: 'Item Name',
    key: 'name',
    render: (item) => (
      <span style={{ fontWeight: '600' }}>
        {item.name || item.itemName}
        {item.isUninitialized && (
          <span style={{ fontSize: '0.75rem', color: 'var(--primary)', marginLeft: '0.4rem', fontWeight: '500' }}>
            (Menu Item)
          </span>
        )}
      </span>
    )
  },
  {
    header: 'Category',
    key: 'category',
    render: (item) => <span className="badge badge-neutral">{item.category}</span>
  },
  {
    header: 'Current Stock',
    key: 'currentStock',
    align: 'right',
    render: (item) => {
      const isCritical = item.currentStock <= item.safetyStock;
      const isZero = item.currentStock === 0;
      return (
        <span style={{
          fontWeight: '600',
          color: isZero ? 'var(--danger-text)' : isCritical ? 'var(--warning-text)' : 'inherit'
        }}>
          {item.currentStock}
        </span>
      );
    }
  },
  {
    header: 'Safety Stock',
    key: 'safetyStock',
    align: 'right',
    render: (item) => <span style={{ color: 'var(--text-secondary)' }}>{item.safetyStock}</span>
  },
  {
    header: 'Status',
    align: 'center',
    render: (item) => {
      const isCritical = item.currentStock <= item.safetyStock;
      const isZero = item.currentStock === 0;

      if (item.isUninitialized) {
        return <span className="badge badge-warning">Not Stocked</span>;
      }
      if (isZero) {
        return <span className="badge badge-danger">Out of Stock</span>;
      }
      if (isCritical) {
        return <span className="badge badge-warning">Low Stock</span>;
      }
      return <span className="badge badge-success">In Stock</span>;
    }
  },
  {
    header: 'Action',
    align: 'right',
    render: (item) => (
      <button
        className={`btn ${item.isUninitialized ? 'btn-primary' : 'btn-secondary'} btn-sm`}
        onClick={() => onOpenRestock && onOpenRestock(item)}
      >
        {item.isUninitialized ? 'Set Stock' : 'Restock'}
      </button>
    )
  }
];
