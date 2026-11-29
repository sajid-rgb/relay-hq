import React from 'react';
import { DataTable } from '../../../components/common/DataTable';
import { masterCatalogColumns } from './masterCatalogColumns';

export const MasterCatalogTable = ({
  items = [],
  isLoading = false,
  pagination,
  onPageChange,
  onPageSizeChange
}) => {
  return (
    <DataTable
      columns={masterCatalogColumns}
      data={items}
      loading={isLoading}
      emptyMessage="No catalog items found. Click 'Create Master Item' to register new SKUs."
      pageSize={pagination?.limit || 10}
      paginationMode="server"
      serverPagination={pagination}
      onPageChange={onPageChange}
      onPageSizeChange={onPageSizeChange}
    />
  );
};
