import React from 'react';
import { formatCurrency } from '../../../utils/formatters';
import { Card } from '../../../components/common/Card';

export const RevenueBars = ({
  chainRevenue = [],
  revLoading = false,
  maxRevenue = 1
}) => {
  return (
    <Card
      title="Revenue by Outlet"
      subtitle="Cross-store sales volume"
      bodyStyle={{ padding: '0.5rem 0', display: 'flex', flexDirection: 'column', gap: '1rem', overflowY: 'auto' }}
    >
      {revLoading ? (
        <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
          Loading revenue data...
        </div>
      ) : chainRevenue.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
          No revenue recorded yet.
        </div>
      ) : (
        chainRevenue.map((outlet) => {
          const rev = parseFloat(outlet.totalRevenue || 0);
          const pct = Math.min(100, Math.max(8, (rev / maxRevenue) * 100));

          return (
            <div key={outlet.outletId} style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem' }}>
                <span style={{ fontWeight: '600' }}>{outlet.outletName}</span>
                <span style={{ fontWeight: '600' }}>{formatCurrency(rev)}</span>
              </div>

              {/* Bar graph */}
              <div style={{ height: '8px', background: '#e2e8f0', borderRadius: '4px', overflow: 'hidden' }}>
                <div
                  style={{
                    height: '100%',
                    width: `${pct}%`,
                    background: 'var(--primary)',
                    borderRadius: '4px',
                    transition: 'width 0.3s ease'
                  }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                <span>Code: {outlet.outletCode}</span>
                <span>{outlet.totalTransactions} orders (avg {formatCurrency(outlet.averageOrderValue)})</span>
              </div>
            </div>
          );
        })
      )}
    </Card>
  );
};
