import React from 'react';
import { formatCurrency } from '../../../utils/formatters';

export const StatTiles = ({ summary }) => {
  return (
    <div className="stat-grid">
      <div className="stat-tile">
        <span className="stat-label">Chain Gross Revenue</span>
        <span className="stat-value">
          {formatCurrency(summary?.totalCompanyRevenue)}
        </span>
        <span className="stat-desc">Total sales across all outlets</span>
      </div>

      <div className="stat-tile">
        <span className="stat-label">Total Orders</span>
        <span className="stat-value">
          {summary?.totalTransactions ?? '—'}
        </span>
        <span className="stat-desc">Completed customer transactions</span>
      </div>

      <div className="stat-tile">
        <span className="stat-label">Active Outlets</span>
        <span className="stat-value">
          {summary?.activeOutletsCount ?? '—'}
        </span>
        <span className="stat-desc">Operational retail stores</span>
      </div>

      <div className="stat-tile">
        <span className="stat-label">Master Catalog Items</span>
        <span className="stat-value">
          {summary?.masterMenuItemsCount ?? '—'}
        </span>
        <span className="stat-desc">Total items in central catalog</span>
      </div>

      <div className="stat-tile">
        <span className="stat-label">Low Stock Alerts</span>
        <span className="stat-value" style={{ color: summary?.lowStockAlertsCount > 0 ? 'var(--warning-text)' : 'inherit' }}>
          {summary?.lowStockAlertsCount ?? '—'}
        </span>
        <span className="stat-desc">Items at or below safety stock</span>
      </div>
    </div>
  );
};
