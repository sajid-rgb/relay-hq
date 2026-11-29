import React from 'react';

export const EditOutletModal = ({
  editingOutlet,
  onClose,
  onSubmit,
  isUpdating,
  setEditingOutlet
}) => {
  if (!editingOutlet) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
        <form onSubmit={onSubmit}>
          <div className="modal-header">
            <h3 className="card-title">Edit Store: {editingOutlet.code}</h3>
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
              <label className="form-label">Outlet Code</label>
              <input
                type="text"
                className="form-input mono"
                value={editingOutlet.code}
                disabled
                style={{ background: 'var(--bg-subtle)', color: 'var(--text-muted)' }}
              />
              <div className="form-helper">Outlet codes are immutable to preserve receipt sequence history.</div>
            </div>

            <div className="form-group">
              <label className="form-label">Outlet Public Name</label>
              <input
                type="text"
                className="form-input"
                value={editingOutlet.name}
                onChange={(e) => setEditingOutlet({ ...editingOutlet, name: e.target.value })}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Physical Address</label>
              <input
                type="text"
                className="form-input"
                value={editingOutlet.address || ''}
                onChange={(e) => setEditingOutlet({ ...editingOutlet, address: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={editingOutlet.isActive}
                  onChange={(e) => setEditingOutlet({ ...editingOutlet, isActive: e.target.checked })}
                />
                <span>Store Operational (Active for Sales &amp; POS)</span>
              </label>
              <div className="form-helper">Disabling prevents cashiers from opening registers at this store.</div>
            </div>
          </div>

          <div className="modal-footer">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={onClose}
              disabled={isUpdating}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary btn-sm"
              disabled={isUpdating}
            >
              {isUpdating ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
