import React, { useMemo } from 'react';
import { DataTable } from '../../../components/common/DataTable';
import { getOrdersColumns } from './ordersColumns';

export const OrdersTable = ({
  orders = [],
  loading = false,
  detailLoading = false,
  onViewReceipt,
  onDownloadInvoice,
  pagination,
  onPageChange,
  onPageSizeChange
}) => {
  const columns = useMemo(
    () => getOrdersColumns({ onViewReceipt, onDownloadInvoice, detailLoading }),
    [onViewReceipt, onDownloadInvoice, detailLoading]
  );

  return (
    <DataTable
      columns={columns}
      data={orders}
      loading={loading}
      emptyMessage="No customer receipts found matching your criteria. Try adjusting your filters or date range."
      pageSize={pagination?.limit || 10}
      paginationMode="server"
      serverPagination={pagination}
      onPageChange={onPageChange}
      onPageSizeChange={onPageSizeChange}
    />
  );
};
