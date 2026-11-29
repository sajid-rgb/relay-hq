import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { DataTable } from '../../../components/common/DataTable';
import { getOutletSalesColumns } from './outletSalesColumns';

export const OutletSalesTable = ({ revenueList = [], loading = false }) => {
  const navigate = useNavigate();
  const columns = useMemo(() => getOutletSalesColumns(navigate), [navigate]);

  return (
    <div className="card" style={{ marginBottom: '1.5rem' }}>
      <div className="card-header">
        <h3 className="card-title">Outlet Sales Breakdown</h3>
      </div>
      <DataTable
        columns={columns}
        data={revenueList}
        loading={loading}
        emptyMessage="No sales data recorded across outlets yet."
        pageSize={10}
      />
    </div>
  );
};
