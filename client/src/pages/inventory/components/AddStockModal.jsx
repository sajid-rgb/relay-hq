import React from 'react';

export const AddStockModal = ({
  show,
  onClose,
  onSubmit,
  isUpdatingStock,
  newStockItemId,
  setNewStockItemId,
  newStockValue,
  setNewStockValue,
  newSafetyValue,
  setNewSafetyValue,
  masterCatalog = [],
  outletName
}) => {
  if (!show) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
        <form onSubmit={onSubmit}>
          <div className="modal-header">
            <h3 className="card-title">Stock Item in Store</h3>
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
              Target Store: <strong>{outletName}</strong>
            </div>

            <div className="form-group">
              <label className="form-label">Select Item from Catalog</label>
              <select
                className="form-select"
                value={newStockItemId}
                onChange={(e) => setNewStockItemId(e.target.value)}
                required
              >
                <option value="">-- Choose an Item to Stock --</option>
                {masterCatalog.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name} ({item.sku}) — {item.category}
                  </option>
                ))}
              </select>
              <div className="form-helper">
                Select any item from the Master Catalog to add stock for this store.
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Initial Stock Quantity (Units)</label>
              <input
                type="number"
                min="0"
                step="1"
                className="form-input mono"
                value={newStockValue}
                onChange={(e) => setNewStockValue(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Safety Stock Threshold</label>
              <input
                type="number"
                min="0"
                step="1"
                className="form-input mono"
                value={newSafetyValue}
                onChange={(e) => setNewSafetyValue(e.target.value)}
                required
              />
              <div className="form-helper">
                Triggers low stock alert when quantity drops at or below this level.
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
              disabled={isUpdatingStock || !newStockItemId}
            >
              {isUpdatingStock ? 'Stocking...' : 'Save & Stock Item'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
