import React from 'react';
import { formatCurrency } from '../../../utils/formatters';

export const PosItemCard = ({ item, stock = 0, onAddToCart }) => {
  const isOutOfStock = stock <= 0;
  const hasOverride =
    item.overridePrice !== null &&
    item.overridePrice !== undefined &&
    parseFloat(item.overridePrice) !== parseFloat(item.basePrice);

  return (
    <div
      className={`pos-item-card ${isOutOfStock ? 'out-of-stock' : ''}`}
      onClick={() => !isOutOfStock && onAddToCart && onAddToCart(item)}
    >
      <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.25rem' }}>
          <span className="badge badge-neutral" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '105px' }}>
            {item.category}
          </span>
          <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
            {item.sku}
          </span>
        </div>

        <div style={{
          fontWeight: '600',
          fontSize: '14px',
          lineHeight: 1.35,
          marginTop: '0.25rem',
          display: '-webkit-box',
          WebkitLineClamp: 2,
          WebkitBoxOrient: 'vertical',
          overflow: 'hidden'
        }}>
          {item.name}
        </div>

        <div style={{
          fontSize: '13px',
          color: 'var(--text-secondary)',
          marginTop: '0.2rem',
          lineHeight: 1.35,
          display: '-webkit-box',
          WebkitLineClamp: 2,
          WebkitBoxOrient: 'vertical',
          overflow: 'hidden',
          minHeight: '2.1rem'
        }}>
          {item.description || ''}
        </div>
      </div>

      <div style={{ marginTop: 'auto', paddingTop: '0.5rem', borderTop: '1px solid var(--border-color)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap' }}>
          <div style={{ minWidth: 0 }}>
            <span style={{ fontSize: '14px', fontWeight: '600', color: 'var(--text-primary)', whiteSpace: 'nowrap' }}>
              {formatCurrency(item.effectivePrice)}
            </span>
            {hasOverride && (
              <span style={{ fontSize: '11px', color: 'var(--text-muted)', textDecoration: 'line-through', marginLeft: '0.35rem', whiteSpace: 'nowrap' }}>
                {formatCurrency(item.basePrice)}
              </span>
            )}
          </div>

          <div style={{ flexShrink: 0 }}>
            {isOutOfStock ? (
              <span className="badge badge-danger" style={{ whiteSpace: 'nowrap', fontSize: '11px', padding: '0.2rem 0.45rem' }}>Out of Stock</span>
            ) : stock <= 5 ? (
              <span className="badge badge-warning" style={{ whiteSpace: 'nowrap', fontSize: '11px', padding: '0.2rem 0.45rem' }}>{stock} left</span>
            ) : (
              <span className="badge badge-success" style={{ whiteSpace: 'nowrap', fontSize: '11px', padding: '0.2rem 0.45rem' }}>{stock} in stock</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
