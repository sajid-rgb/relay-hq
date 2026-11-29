import React, { useState, useEffect, useMemo } from 'react';
import {
  useGetOutletsQuery,
  useGetTopItemsByOutletQuery,
  useGetRevenueByOutletQuery
} from '../../store/api/apiSlice';
import { useAuth } from '../../context/AuthContext';
import { OutletSelector } from '../../components/common/OutletSelector';
import { TopItemsTable } from './components/TopItemsTable';
import { RevenueBars } from './components/RevenueBars';
import { Calendar, AlertCircle, FileDown } from 'lucide-react';
import { generateReportPdf } from '../../utils/reportPdfGenerator';

export const ReportsPage = () => {
  const { user, isHqAdmin } = useAuth();
  const { data: outletsData } = useGetOutletsQuery({ all: true });
  const outlets = outletsData?.data || [];

  const [selectedOutletId, setSelectedOutletId] = useState(user?.outletId || 1);

  useEffect(() => {
    if (isHqAdmin && outlets.length > 0 && !selectedOutletId) {
      setSelectedOutletId(outlets[0].id);
    }
  }, [isHqAdmin, outlets, selectedOutletId]);

  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const filterParams = {
    ...(startDate ? { startDate } : {}),
    ...(endDate ? { endDate } : {})
  };

  const {
    data: topItemsData,
    isLoading: topLoading,
    error: topError
  } = useGetTopItemsByOutletQuery(
    { outletId: selectedOutletId, ...filterParams },
    { skip: !selectedOutletId }
  );

  const {
    data: revenueData,
    isLoading: revLoading,
    error: revError
  } = useGetRevenueByOutletQuery(filterParams, { skip: !isHqAdmin });

  const topItems = useMemo(() => {
    const raw = topItemsData?.data?.topSellingItems;
    
    if (!raw) return [];
    if (Array.isArray(raw)) return raw;
    return [];
  }, [topItemsData]);

  const outletReport = topItemsData?.data || null;
  const chainRevenue = revenueData?.data || [];

  const maxRevenue = Math.max(...chainRevenue.map((r) => parseFloat(r.totalRevenue || 0)), 1);
  const loading = topLoading || (isHqAdmin && revLoading);
  const error = topError || (isHqAdmin && revError);

  const activeOutlet = outlets.find((o) => o.id === parseInt(selectedOutletId, 10));

  const [isExporting, setIsExporting] = useState(false);

  const handleExportPdf = () => {
    setIsExporting(true);
    try {
      generateReportPdf({
        outletName: outletReport?.outlet?.name || activeOutlet?.name || `Outlet #${selectedOutletId}`,
        outletCode: outletReport?.outlet?.code || activeOutlet?.code || `OUT-${selectedOutletId}`,
        startDate,
        endDate,
        topItems,
        chainRevenue,
        isHqAdmin,
        user
      });
    } catch (err) {
      console.error('Failed to export analytics report PDF:', err);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
        <div>
          <h2 className="page-title">Sales &amp; Financial Analytics</h2>
          <p className="page-subtitle">
            Consolidated gross sales volume, average transaction size, and best-performing menu items.
          </p>
        </div>

        <div>
          <button
            className="btn btn-primary btn-sm"
            onClick={handleExportPdf}
            disabled={loading || isExporting}
            title="Download executive analytics report as PDF"
          >
            <FileDown size={14} className={isExporting ? 'spin' : ''} />
            {isExporting ? 'Generating PDF...' : 'Export PDF Report'}
          </button>
        </div>
      </div>

      {error && (
        <div style={{
          background: 'var(--danger-bg)',
          color: 'var(--danger-text)',
          border: '1px solid var(--danger-border)',
          borderRadius: 'var(--radius-sm)',
          padding: '0.65rem 0.85rem',
          fontSize: '0.825rem',
          marginBottom: '1rem',
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem'
        }}>
          <AlertCircle size={15} />
          <span>{error?.data?.message || 'Failed to load report analytics'}</span>
        </div>
      )}

      <OutletSelector
        outlets={outlets}
        selectedOutletId={selectedOutletId}
        onChange={setSelectedOutletId}
        isHqAdmin={isHqAdmin}
        label="Store Scope:"
        rightContent={
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
              <Calendar size={14} /> Date Range:
            </div>
            <input
              type="date"
              className="form-input"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              style={{ width: 'auto', padding: '0.3rem 0.5rem', fontSize: '0.8rem' }}
            />
            <span style={{ color: 'var(--text-muted)' }}>to</span>
            <input
              type="date"
              className="form-input"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              style={{ width: 'auto', padding: '0.3rem 0.5rem', fontSize: '0.8rem' }}
            />
            {(startDate || endDate) && (
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  setStartDate('');
                  setEndDate('');
                }}
                style={{ fontSize: '0.75rem', padding: '0.3rem 0.5rem' }}
              >
                Clear
              </button>
            )}
          </div>
        }
      />

      <div style={{
        display: 'grid',
        gridTemplateColumns: isHqAdmin ? '1fr 1fr' : '1fr',
        gridAutoRows: '1fr',
        gap: '1.25rem',
        alignItems: 'stretch'
      }}>
        <TopItemsTable
          topItems={topItems}
          topLoading={topLoading}
          outletName={outletReport?.outlet?.name || (activeOutlet ? activeOutlet.name : `Outlet #${selectedOutletId}`)}
        />

        {isHqAdmin && (
          <RevenueBars
            chainRevenue={chainRevenue}
            revLoading={revLoading}
            maxRevenue={maxRevenue}
          />
        )}
      </div>
    </div>
  );
};
