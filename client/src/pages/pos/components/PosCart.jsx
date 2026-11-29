import React from 'react';
import { ShoppingCart, Plus, Minus, Trash2, Check, ShieldAlert } from 'lucide-react';
import { formatCurrency } from '../../../utils/formatters';
import { Card } from '../../../components/common/Card';

export const PosCart = ({
  cart = [],
  updateQuantity,
  removeFromCart,
  clearCart,
  subtotal = 0,
  taxRate = 0.05,
  setTaxRate,
  taxAmount = 0,
  totalAmount = 0,
  handleCheckout,
  checkoutLoading = false,
  isHqAdmin = false
}) => {
  const totalItemCount = cart.reduce((a, b) => a + b.quantity, 0);

  return (
    <Card
      className="pos-cart"
      title="Current Order"
      icon={<ShoppingCart size={18} color="var(--primary)" />}
      badge={
        <span className="badge badge-neutral" style={{ marginLeft: '0.2rem' }}>
          {totalItemCount} {totalItemCount === 1 ? 'item' : 'items'}
        </span>
      }
      actions={
        cart.length > 0 && (
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={clearCart}
            style={{ fontSize: '12px', padding: '0.25rem 0.55rem' }}
          >
            Clear All
          </button>
        )
      }
      noPadding
      bodyStyle={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}
      footer={
        <div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', fontSize: '13px', marginBottom: '0.85rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Subtotal:</span>
              <span style={{ fontWeight: '500' }}>{formatCurrency(subtotal)}</span>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Tax Rate:</span>
              <div style={{ display: 'flex', gap: '0.25rem' }}>
                {[0.0, 0.05, 0.08].map((rate) => (
                  <button
                    key={rate}
                    type="button"
                    className={`btn btn-sm ${taxRate === rate ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => setTaxRate(rate)}
                    style={{ padding: '0.15rem 0.45rem', fontSize: '12px' }}
                  >
                    {(rate * 100).toFixed(0)}%
                  </button>
                ))}
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Tax Amount:</span>
              <span>{formatCurrency(taxAmount)}</span>
            </div>

            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontWeight: '600',
              fontSize: '18px',
              borderTop: '1px solid var(--border-color)',
              paddingTop: '0.5rem',
              marginTop: '0.25rem'
            }}>
              <span>Total:</span>
              <span style={{ color: 'var(--primary)' }}>{formatCurrency(totalAmount)}</span>
            </div>
          </div>

          {isHqAdmin ? (
            <div style={{
              background: 'var(--neutral-bg, #f8fafc)',
              border: '1px solid var(--border-color, #e2e8f0)',
              borderRadius: 'var(--radius-sm)',
              padding: '0.75rem 0.85rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.65rem',
              fontSize: '12px',
              color: 'var(--text-secondary)'
            }}>
              <ShieldAlert size={20} color="var(--primary)" style={{ flexShrink: 0 }} />
              <div>
                <div style={{ fontWeight: '600', color: 'var(--text-primary)', marginBottom: '0.15rem' }}>
                  HQ Admin Preview Mode
                </div>
                <span>Point-of-sale checkout is restricted to outlet cashiers and managers.</span>
              </div>
            </div>
          ) : (
            <button
              type="button"
              className="btn btn-primary"
              disabled={cart.length === 0 || checkoutLoading}
              onClick={handleCheckout}
              style={{ width: '100%', padding: '0.75rem', justifyContent: 'center', fontSize: '15px', fontWeight: '600' }}
            >
              {checkoutLoading ? (
                'Processing Order...'
              ) : (
                <>
                  <Check size={18} />
                  <span>Charge {formatCurrency(totalAmount)}</span>
                </>
              )}
            </button>
          )}
        </div>
      }
    >
      <div style={{ flex: 1, overflowY: 'auto', padding: '0.85rem 1rem' }}>
        {cart.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '3.5rem 1rem', color: 'var(--text-muted)', fontSize: '14px' }}>
            <ShoppingCart size={40} style={{ margin: '0 auto 0.75rem auto', opacity: 0.35 }} />
            <div style={{ fontWeight: '600', color: 'var(--text-primary)', marginBottom: '0.25rem' }}>Order is empty</div>
            <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
              Click items from the catalog to add them to this order
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            {cart.map((item) => (
              <div
                key={item.menuItemId}
                style={{
                  background: 'var(--bg-surface)',
                  border: '1px solid var(--border-color)',
                  borderRadius: 'var(--radius-md)',
                  padding: '0.75rem'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div style={{ flex: 1, paddingRight: '0.5rem' }}>
                    <div style={{ fontWeight: '600', fontSize: '14px' }}>{item.name}</div>
                    <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                      {formatCurrency(item.unitPrice)} each
                    </div>
                  </div>

                  <div style={{ fontWeight: '600', fontSize: '14px' }}>
                    {formatCurrency(item.unitPrice * item.quantity)}
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.5rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => updateQuantity(item.menuItemId, -1)}
                      style={{ padding: '0.2rem 0.45rem' }}
                      title="Decrease Quantity"
                    >
                      <Minus size={12} />
                    </button>
                    <span style={{ minWidth: '24px', textAlign: 'center', fontWeight: '600', fontSize: '13px' }}>
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => updateQuantity(item.menuItemId, 1)}
                      style={{ padding: '0.2rem 0.45rem' }}
                      title="Increase Quantity"
                    >
                      <Plus size={12} />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => removeFromCart(item.menuItemId)}
                    style={{ background: 'transparent', border: 'none', color: 'var(--danger)', cursor: 'pointer', padding: '0.25rem' }}
                    title="Remove Item"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </Card>
  );
};
