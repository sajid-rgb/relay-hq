import React, { useMemo } from 'react';
import { DataTable } from '../../../components/common/DataTable';
import { getOutletsColumns } from './outletsColumns';

export const OutletsTable = ({
  outlets = [],
  isLoading = false,
  isHqAdmin = false,
  onEdit,
  pagination,
  onPageChange,
  onPageSizeChange
}) => {
  const columns = useMemo(
    () => getOutletsColumns({ isHqAdmin, onEdit }),
    [isHqAdmin, onEdit]
  );

  return (
    <DataTable
      columns={columns}
      data={outlets}
      loading={isLoading}
      emptyMessage="No outlets registered yet. Click 'Register New Outlet' to create one."
      pageSize={pagination?.limit || 10}
      paginationMode="server"
      serverPagination={pagination}
      onPageChange={onPageChange}
      onPageSizeChange={onPageSizeChange}
    />
  );
};
