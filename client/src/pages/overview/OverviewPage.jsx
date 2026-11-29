import React from 'react';
import {
  useGetHqSummaryReportQuery,
  useGetRevenueByOutletQuery
} from '../../store/api/apiSlice';
import { StatTiles } from './components/StatTiles';
import { OutletSalesTable } from './components/OutletSalesTable';
import { QuickOps } from './components/QuickOps';

export const OverviewPage = () => {
  const {
    data: summaryData,
    isLoading: sumLoading,
    error: sumError
  } = useGetHqSummaryReportQuery();

  const {
    data: revenueData,
    isLoading: revLoading,
    error: revError
  } = useGetRevenueByOutletQuery();

  const summary = summaryData?.data?.overview || summaryData?.data || null;
  const revenueList = revenueData?.data || [];
  const loading = sumLoading || revLoading;
  const error = sumError || revError;

  return (
    <div>
      <div style={{ marginBottom: '1.25rem' }}>
        <h2 className="page-title">Executive HQ Summary</h2>
        <p className="page-subtitle">
          Consolidated multi-outlet operations, financial metrics, and stock thresholds.
        </p>
      </div>

      {error && (
        <div className="card" style={{ borderColor: 'var(--danger-border)', background: 'var(--danger-bg)', marginBottom: '1.25rem' }}>
          <div style={{ color: 'var(--danger-text)', fontSize: '0.85rem' }}>
            {error?.data?.message || 'Failed to load executive summary'}
          </div>
        </div>
      )}

      <StatTiles summary={summary} />
      <OutletSalesTable revenueList={revenueList} loading={loading} />
      <QuickOps />
    </div>
  );
};
