import React from 'react';
import { Store } from 'lucide-react';

export const OutletSelector = ({
  outlets = [],
  selectedOutletId,
  onChange,
  isHqAdmin = false,
  label = 'Selected Store:',
  showCount = true,
  rightContent = null,
  style = {}
}) => {
  const activeOutlet = outlets.find((o) => o.id === parseInt(selectedOutletId, 10));

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '0.75rem',
        marginBottom: '1.25rem',
        background: 'var(--bg-surface)',
        padding: '0.85rem 1.15rem',
        border: '1px solid var(--border-color)',
        borderRadius: 'var(--radius-md)',
        boxShadow: 'var(--shadow-sm)',
        ...style
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontWeight: '600', fontSize: '14px', color: 'var(--text-primary)' }}>
          <Store size={18} color="var(--primary)" /> {label}
        </div>

        {isHqAdmin ? (
          <select
            className="form-select"
            value={selectedOutletId || ''}
            onChange={(e) => onChange && onChange(Number(e.target.value))}
            style={{ width: 'auto', minWidth: '220px', padding: '0.4rem 0.65rem' }}
          >
            {outlets.map((o) => (
              <option key={o.id} value={o.id}>
                {o.name} ({o.code})
              </option>
            ))}
          </select>
        ) : (
          <span className="badge badge-neutral" style={{ fontSize: '13px' }}>
            {activeOutlet ? `${activeOutlet.name} (${activeOutlet.code})` : `Outlet #${selectedOutletId}`}
          </span>
        )}

        {showCount && outlets.length > 0 && isHqAdmin && (
          <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
            ({outlets.length} {outlets.length === 1 ? 'outlet' : 'outlets'})
          </span>
        )}
      </div>

      {rightContent && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          {rightContent}
        </div>
      )}
    </div>
  );
};
