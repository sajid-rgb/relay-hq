import React from 'react';

export const CreateOutletModal = ({
  show,
  onClose,
  onSubmit,
  isCreating,
  code,
  setCode,
  name,
  setName,
  address,
  setAddress
}) => {
  if (!show) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
        <form onSubmit={onSubmit}>
          <div className="modal-header">
            <h3 className="card-title">Register New Store Outlet</h3>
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
              <label className="form-label">Store Code (Unique Identifier)</label>
              <input
                type="text"
                className="form-input mono"
                placeholder="e.g. OUT-DT, OUT-MALL"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                required
              />
              <div className="form-helper">Prefix used for sequential receipts (e.g. REC-OUT-DT-000001).</div>
            </div>

            <div className="form-group">
              <label className="form-label">Outlet Public Name</label>
              <input
                type="text"
                className="form-input"
                placeholder="e.g. Downtown Flagship Store"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Physical Address</label>
              <input
                type="text"
                className="form-input"
                placeholder="e.g. 100 Main St, Suite 400"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
              />
            </div>
          </div>

          <div className="modal-footer">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={onClose}
              disabled={isCreating}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary btn-sm"
              disabled={isCreating}
            >
              {isCreating ? 'Registering...' : 'Register Outlet'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
