import React from 'react';

export const RestockModal = ({
  show,
  onClose,
  onSubmit,
  isUpdatingStock,
  restockItem,
  stockValue,
  setStockValue,
  safetyValue,
  setSafetyValue,
  outletName
}) => {
  if (!show || !restockItem) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
        <form onSubmit={onSubmit}>
          <div className="modal-header">
            <h3 className="card-title">Adjust Stock: {restockItem.name}</h3>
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
              <div>Universal SKU: <strong className="mono">{restockItem.sku}</strong></div>
              <div>Store: <strong>{outletName}</strong></div>
            </div>

            <div className="form-group">
              <label className="form-label">Current Stock Count</label>
              <input
                type="number"
                min="0"
                step="1"
                className="form-input mono"
                value={stockValue}
                onChange={(e) => setStockValue(e.target.value)}
                required
                autoFocus
              />
              <div className="form-helper">
                Database enforces non-negative checks (`current_stock &gt;= 0`).
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Safety Stock Alert Threshold</label>
              <input
                type="number"
                min="0"
                step="1"
                className="form-input mono"
                value={safetyValue}
                onChange={(e) => setSafetyValue(e.target.value)}
                required
              />
              <div className="form-helper">
                Triggers a low-stock alert when quantity drops at or below this level.
              </div>
            </div>
          </div>

          <div className="modal-footer">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={onClose}
              disabled={isUpdatingStock}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary btn-sm"
              disabled={isUpdatingStock}
            >
              {isUpdatingStock ? 'Updating...' : 'Update Stock Level'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
