import React, { useMemo } from 'react';
import { Users } from 'lucide-react';
import { DataTable } from '../../../components/common/DataTable';
import { Card } from '../../../components/common/Card';
import { getStaffColumns } from './staffColumns';

export const StaffTable = ({
  users = [],
  outlets = [],
  usersLoading = false,
  pagination,
  onPageChange,
  onPageSizeChange
}) => {
  const columns = useMemo(() => getStaffColumns(outlets), [outlets]);

  return (
    <Card
      title="Staff Directory"
      icon={<Users size={16} color="var(--primary)" />}
      noPadding
    >
      <DataTable
        columns={columns}
        data={users}
        loading={usersLoading}
        emptyMessage="No staff records found. Use the form to register personnel."
        pageSize={pagination?.limit || 10}
        paginationMode="server"
        serverPagination={pagination}
        onPageChange={onPageChange}
        onPageSizeChange={onPageSizeChange}
      />
    </Card>
  );
};
