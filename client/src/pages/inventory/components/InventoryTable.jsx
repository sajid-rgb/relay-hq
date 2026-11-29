import React, { useMemo } from 'react';
import { Plus } from 'lucide-react';
import { DataTable } from '../../../components/common/DataTable';
import { getInventoryColumns } from './inventoryColumns';

export const InventoryTable = ({
  inventoryList = [],
  invLoading = false,
  onOpenRestock,
  onOpenAddStock,
  pagination,
  onPageChange,
  onPageSizeChange
}) => {
  const columns = useMemo(
    () => getInventoryColumns({ onOpenRestock }),
    [onOpenRestock]
  );

  return (
    <DataTable
      columns={columns}
      data={inventoryList}
      loading={invLoading}
      emptyMessage={
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.75rem' }}>
          <div>No inventory records found for this outlet.</div>
          <button className="btn btn-primary btn-sm" onClick={onOpenAddStock}>
            <Plus size={14} /> Stock an Item
          </button>
        </div>
      }
      pageSize={pagination?.limit || 10}
      paginationMode="server"
      serverPagination={pagination}
      onPageChange={onPageChange}
      onPageSizeChange={onPageSizeChange}
    />
  );
};
