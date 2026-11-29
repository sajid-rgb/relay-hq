import React from 'react';

export const AssignMasterModal = ({
  show,
  onClose,
  onSubmit,
  isAssigning,
  assignItemId,
  setAssignItemId,
  assignOverridePrice,
  setAssignOverridePrice,
  availableToAssign = []
}) => {
  if (!show) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
        <form onSubmit={onSubmit}>
          <div className="modal-header">
            <h3 className="card-title">Assign Catalog Item to Store</h3>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={onClose}
            >
              &times;
            </button>
          </div>

          <div className="modal-body">
            <div className="form-group">
              <label className="form-label">Select Master Catalog Item</label>
              <select
                className="form-select"
                value={assignItemId}
                onChange={(e) => {
                  setAssignItemId(e.target.value);
                  setAssignOverridePrice('');
                }}
                required
              >
                <option value="">-- Choose from Master Catalog --</option>
                {availableToAssign.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.sku}) — Base ${parseFloat(m.basePrice).toFixed(2)}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Outlet Override Price (Optional)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                className="form-input mono"
                placeholder="Leave blank to inherit base price"
                value={assignOverridePrice}
                onChange={(e) => setAssignOverridePrice(e.target.value)}
              />
              <div className="form-helper">
                If blank, the outlet will sell this item at its HQ catalog base price.
              </div>
            </div>
          </div>

          <div className="modal-footer">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={onClose}
              disabled={isAssigning}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary btn-sm"
              disabled={isAssigning || !assignItemId}
            >
              {isAssigning ? 'Assigning...' : 'Assign to Outlet'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
