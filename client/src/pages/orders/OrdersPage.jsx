import React, { useState, useEffect } from 'react';
import {
  useGetOutletsQuery,
  useGetOrdersByOutletQuery,
  useLazyGetOrderByIdQuery
} from '../../store/api/apiSlice';
import { useAuth } from '../../context/AuthContext';
import { ReceiptModal } from '../../components/common/ReceiptModal';
import { OutletSelector } from '../../components/common/OutletSelector';
import { OrdersTable } from './components/OrdersTable';
import { AlertCircle, Search, Calendar } from 'lucide-react';
import { generateInvoicePdf } from '../../utils/invoicePdfGenerator';

export const OrdersPage = () => {
  const { user, isHqAdmin } = useAuth();
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const { data: outletsData } = useGetOutletsQuery({ all: true });
  const outlets = outletsData?.data || [];

  const [selectedOutletId, setSelectedOutletId] = useState(user?.outletId || 1);

  useEffect(() => {
    if (isHqAdmin && outlets.length > 0 && !selectedOutletId) {
      setSelectedOutletId(outlets[0].id);
      setPage(1);
    }
  }, [isHqAdmin, outlets, selectedOutletId]);

  useEffect(() => {
    setPage(1);
  }, [selectedOutletId, debouncedSearch, statusFilter, startDate, endDate]);

  const {
    data: ordersData,
    isLoading: loading,
    error: ordersError
  } = useGetOrdersByOutletQuery(
    {
      outletId: selectedOutletId,
      page,
      limit,
      search: debouncedSearch.trim() || undefined,
      status: statusFilter !== 'ALL' ? statusFilter : undefined,
      startDate: startDate || undefined,
      endDate: endDate || undefined
    },
    { skip: !selectedOutletId }
  );

  const [triggerGetOrder, { isFetching: detailLoading }] = useLazyGetOrderByIdQuery();

  const orders = ordersData?.data || [];

  const [viewingOrder, setViewingOrder] = useState(null);

  const handleViewReceipt = async (orderId) => {
    try {
      const res = await triggerGetOrder(orderId).unwrap();
      if (res.success && res.data) {
        setViewingOrder(res.data);
      }
    } catch (err) {
      alert(`Could not load order details: ${err?.data?.message || err?.message}`);
    }
  };

  const [downloadingId, setDownloadingId] = useState(null);

  const handleDownloadInvoice = async (orderId) => {
    setDownloadingId(orderId);
    try {
      const res = await triggerGetOrder(orderId).unwrap();
      if (res.success && res.data) {
        generateInvoicePdf(res.data);
      }
    } catch (err) {
      alert(`Could not download invoice: ${err?.data?.message || err?.message}`);
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <div>
      <div style={{ marginBottom: '1.25rem' }}>
        <h2 className="page-title">Receipts &amp; Order History</h2>
        <p className="page-subtitle">
          Chronological audit log of completed transactions and monotonic sequential receipt numbers.
        </p>
      </div>

      {ordersError && (
        <div style={{
          background: 'var(--danger-bg)',
          color: 'var(--danger-text)',
          border: '1px solid var(--danger-border)',
          borderRadius: 'var(--radius-sm)',
          padding: '0.65rem 0.85rem',
          fontSize: '0.825rem',
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
          marginBottom: '1rem'
        }}>
          <AlertCircle size={15} />
          <span>{ordersError?.data?.message || 'Failed to fetch outlet transactions'}</span>
        </div>
      )}

      <OutletSelector
        outlets={outlets}
        selectedOutletId={selectedOutletId}
        onChange={(id) => {
          setSelectedOutletId(id);
          setPage(1);
        }}
        isHqAdmin={isHqAdmin}
        label="Selected Store:"
        rightContent={
          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
            Total Orders: <strong className="mono">{ordersData?.pagination?.total ?? orders.length}</strong>
          </div>
        }
      />

      <div style={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: '0.75rem',
        alignItems: 'center',
        background: '#ffffff',
        padding: '0.75rem 1rem',
        border: '1px solid var(--border-light)',
        borderRadius: 'var(--radius-md)',
        marginBottom: '1rem'
      }}>
        <div style={{ position: 'relative', flex: '1 1 240px', minWidth: '220px' }}>
          <input
            type="text"
            className="form-input"
            placeholder="Search by receipt # or item..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ paddingLeft: '2.25rem' }}
          />
          <Search size={15} color="var(--text-muted)" style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)' }} />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Status:</span>
          <select
            className="form-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            style={{ width: 'auto', padding: '0.35rem 0.6rem', fontSize: '0.825rem' }}
          >
            <option value="ALL">All Statuses</option>
            <option value="COMPLETED">Completed</option>
            <option value="REFUNDED">Refunded</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
            <Calendar size={14} /> Dates:
          </div>
          <input
            type="date"
            className="form-input"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            style={{ width: 'auto', padding: '0.3rem 0.5rem', fontSize: '0.8rem' }}
            title="Start date"
          />
          <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>to</span>
          <input
            type="date"
            className="form-input"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            style={{ width: 'auto', padding: '0.3rem 0.5rem', fontSize: '0.8rem' }}
            title="End date"
          />
        </div>

        {(search || statusFilter !== 'ALL' || startDate || endDate) && (
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              setSearch('');
              setStatusFilter('ALL');
              setStartDate('');
              setEndDate('');
            }}
            style={{ fontSize: '0.75rem', padding: '0.3rem 0.6rem' }}
          >
            Clear Filters
          </button>
        )}

        <div style={{ marginLeft: 'auto', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
          Showing: <strong className="mono">{orders.length}</strong> of <strong className="mono">{ordersData?.pagination?.total ?? orders.length}</strong>
        </div>
      </div>

      <OrdersTable
        orders={orders}
        loading={loading}
        detailLoading={detailLoading || !!downloadingId}
        onViewReceipt={handleViewReceipt}
        onDownloadInvoice={handleDownloadInvoice}
        pagination={ordersData?.pagination}
        onPageChange={(p) => setPage(p)}
        onPageSizeChange={(s) => {
          setLimit(s);
          setPage(1);
        }}
      />

      {viewingOrder && (
        <ReceiptModal
          order={viewingOrder}
          onClose={() => setViewingOrder(null)}
        />
      )}
    </div>
  );
};
