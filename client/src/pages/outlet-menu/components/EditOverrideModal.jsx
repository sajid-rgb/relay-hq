import React from 'react';
import { formatCurrency } from '../../../utils/formatters';

export const EditOverrideModal = ({
  editingItem,
  onClose,
  onSubmit,
  isSaving,
  editPrice,
  setEditPrice
}) => {
  if (!editingItem) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
        <form onSubmit={onSubmit}>
          <div className="modal-header">
            <h3 className="card-title">Override Price for {editingItem.name}</h3>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={onClose}
            >
              &times;
            </button>
          </div>

          <div className="modal-body">
            <div style={{ background: 'var(--bg-subtle)', padding: '0.75rem', borderRadius: '4px', marginBottom: '1rem', fontSize: '0.8rem' }}>
              <div>Universal SKU: <strong className="mono">{editingItem.sku}</strong></div>
              <div>HQ Catalog Base Price: <strong className="mono">{formatCurrency(editingItem.basePrice)}</strong></div>
            </div>

            <div className="form-group">
              <label className="form-label">Outlet Override Price (USD)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                className="form-input mono"
                placeholder={`e.g. 10.50 (Leave blank to revert to Base Price)`}
                value={editPrice}
                onChange={(e) => setEditPrice(e.target.value)}
              />
              <div className="form-helper">
                Leave blank to clear override and revert back to {formatCurrency(editingItem.basePrice)}.
              </div>
            </div>
          </div>

          <div className="modal-footer">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={onClose}
              disabled={isSaving}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary btn-sm"
              disabled={isSaving}
            >
              {isSaving ? 'Saving...' : 'Save Price Override'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
