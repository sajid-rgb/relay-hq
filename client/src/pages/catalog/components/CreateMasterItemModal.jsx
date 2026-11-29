import React from 'react';

export const CreateMasterItemModal = ({
  show,
  onClose,
  onSubmit,
  submitting,
  sku,
  setSku,
  name,
  setName,
  category,
  setCategory,
  basePrice,
  setBasePrice,
  description,
  setDescription
}) => {
  if (!show) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
        <form onSubmit={onSubmit}>
          <div className="modal-header">
            <h3 className="card-title">Create Master Catalog Item</h3>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={onClose}
            >
              &times;
            </button>
          </div>

          <div className="modal-body">
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              <div className="form-group">
                <label className="form-label">Universal SKU</label>
                <input
                  type="text"
                  className="form-input mono"
                  placeholder="e.g. BGR-TRP"
                  value={sku}
                  onChange={(e) => setSku(e.target.value.toUpperCase())}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Category</label>
                <select
                  className="form-select"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  required
                >
                  <option value="Food">Food</option>
                  <option value="Beverage">Beverage</option>
                  <option value="Sides">Sides</option>
                  <option value="Dessert">Dessert</option>
                </select>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Item Name</label>
              <input
                type="text"
                className="form-input"
                placeholder="e.g. Triple Angus Cheeseburger"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Default Base Price (USD)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                className="form-input mono"
                placeholder="e.g. 14.50"
                value={basePrice}
                onChange={(e) => setBasePrice(e.target.value)}
                required
              />
              <div className="form-helper">Individual outlets can override this price.</div>
            </div>

            <div className="form-group">
              <label className="form-label">Description (Optional)</label>
              <textarea
                className="form-textarea"
                rows={2}
                placeholder="Ingredients, preparation details, allergens"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
          </div>

          <div className="modal-footer">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={onClose}
              disabled={submitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary btn-sm"
              disabled={submitting}
            >
              {submitting ? 'Creating...' : 'Create Item'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
