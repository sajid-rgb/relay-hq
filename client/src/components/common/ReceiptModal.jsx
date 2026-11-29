import React from 'react';
import { Printer, CheckCircle, X, FileDown } from 'lucide-react';
import { generateInvoicePdf } from '../../utils/invoicePdfGenerator';

export const ReceiptModal = ({ order, onClose }) => {
  if (!order) return null;

  const handlePrint = () => {
    window.print();
  };

  const items = order.items || [];
  const formattedDate = order.createdAt
    ? new Date(order.createdAt).toLocaleString('en-US', {
        dateStyle: 'medium',
        timeStyle: 'short'
      })
    : new Date().toLocaleString();

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-dialog" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '400px' }}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--success-text)' }}>
            <CheckCircle size={16} />
            <span style={{ fontWeight: '600', fontSize: '0.9rem' }}>Transaction Completed</span>
          </div>
          <button className="btn btn-secondary btn-sm" onClick={onClose}>
            <X size={14} />
          </button>
        </div>

        <div className="modal-body" style={{ background: '#f8fafc', padding: '1rem' }}>
          <div className="receipt-paper">
            {/* Header */}
            <div style={{ textAlign: 'center', marginBottom: '0.75rem' }}>
              <div style={{ fontWeight: '700', fontSize: '15px', textTransform: 'uppercase' }}>
                {order.outletName || 'F&B Store'}
              </div>
              <div style={{ fontSize: '12px', color: '#6b7280' }}>
                Outlet Code: {order.outletCode || `OUT-${order.outletId}`}
              </div>
              <div style={{ fontSize: '12px', color: '#6b7280' }}>
                Customer Sales Receipt
              </div>
            </div>

            <div className="receipt-divider" />

            {/* Meta */}
            <div style={{ fontSize: '13px', display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#6b7280' }}>Receipt #:</span>
                <span style={{ fontWeight: '600' }}>{order.receiptNumber}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#6b7280' }}>Order ID:</span>
                <span>#{order.id}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#6b7280' }}>Date:</span>
                <span>{formattedDate}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#6b7280' }}>Cashier:</span>
                <span>{order.cashierName || 'Staff'}</span>
              </div>
            </div>

            <div className="receipt-divider" />

            <div style={{ fontSize: '13px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr auto auto', gap: '0.5rem', fontWeight: '600', marginBottom: '0.35rem', color: '#4b5563' }}>
                <span>Item</span>
                <span style={{ textAlign: 'right' }}>Qty</span>
                <span style={{ textAlign: 'right' }}>Total</span>
              </div>

              {items.map((item, idx) => (
                <div
                  key={idx}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr auto auto',
                    gap: '0.5rem',
                    padding: '0.25rem 0',
                    borderBottom: '1px dashed #e5e7eb'
                  }}
                >
                  <div>
                    <div>{item.name}</div>
                    <div style={{ fontSize: '11px', color: '#9ca3af' }}>@{item.unitPrice}</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>x{item.quantity}</div>
                  <div style={{ textAlign: 'right', fontWeight: '600' }}>
                    ${Number(item.subtotal || item.unitPrice * item.quantity).toFixed(2)}
                  </div>
                </div>
              ))}
            </div>

            <div className="receipt-divider" />

            <div style={{ fontSize: '13px', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Subtotal:</span>
                <span>${Number(order.subtotal || 0).toFixed(2)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Tax:</span>
                <span>${Number(order.taxAmount || 0).toFixed(2)}</span>
              </div>
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontWeight: '600',
                fontSize: '16px',
                borderTop: '1px solid #111827',
                paddingTop: '0.35rem',
                marginTop: '0.2rem'
              }}>
                <span>TOTAL:</span>
                <span>${Number(order.totalAmount || 0).toFixed(2)}</span>
              </div>
            </div>

            <div className="receipt-divider" />

            <div style={{ textAlign: 'center', fontSize: '12px', color: '#6b7280' }}>
              <div>*** THANK YOU FOR YOUR VISIT ***</div>
              <div style={{ marginTop: '0.35rem', letterSpacing: '0.2em', fontFamily: 'monospace' }}>
                ||| | |||| | |||||| || | |||
              </div>
            </div>
          </div>
        </div>

        <div className="modal-footer" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <button className="btn btn-secondary btn-sm" onClick={onClose}>
            Close
          </button>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button className="btn btn-secondary btn-sm" onClick={handlePrint} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
              <Printer size={13} />
              <span>Print</span>
            </button>
            <button
              className="btn btn-primary btn-sm"
              onClick={() => generateInvoicePdf(order)}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
              title="Download 80mm thermal receipt PDF"
            >
              <FileDown size={14} />
              <span>Receipt PDF</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
