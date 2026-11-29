import React, { useMemo } from 'react';
import { DataTable } from '../../../components/common/DataTable';
import { Card } from '../../../components/common/Card';
import { topItemsColumns } from './topItemsColumns';

export const TopItemsTable = ({
  topItems = [],
  topLoading = false,
  outletName = ''
}) => {
  const displayItems = useMemo(() => {
    return (topItems || []).slice(0, 10);
  }, [topItems]);

  return (
    <Card
      title="Top Selling Items"
      subtitle={`Ranked by volume for ${outletName}`}
      badge={<span className="badge badge-neutral">{displayItems.length} {displayItems.length === 1 ? 'item' : 'items'}</span>}
      noPadding
    >
      <DataTable
        columns={topItemsColumns}
        data={displayItems}
        loading={topLoading}
        emptyMessage="No sales recorded for this outlet in the selected date window."
        pageSize={10}
        showPagination={false}
      />
    </Card>
  );
};
