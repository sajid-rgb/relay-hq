import React, { useMemo } from 'react';
import { Plus } from 'lucide-react';
import { DataTable } from '../../../components/common/DataTable';
import { getOutletMenuColumns } from './outletMenuColumns';

export const OutletMenuTable = ({
  outletMenu = [],
  menuLoading = false,
  isHqAdmin = false,
  isRemoving = false,
  onToggleAvailable,
  onEditOverride,
  onUnassign,
  onOpenAssign
}) => {
  const columns = useMemo(
    () =>
      getOutletMenuColumns({
        isHqAdmin,
        isRemoving,
        onToggleAvailable,
        onEditOverride,
        onUnassign
      }),
    [isHqAdmin, isRemoving, onToggleAvailable, onEditOverride, onUnassign]
  );

  return (
    <div className="card">
      <div className="card-header">
        <h3 className="card-title">Assigned Menu Items</h3>
        {isHqAdmin && (
          <button className="btn btn-primary btn-sm" onClick={onOpenAssign}>
            <Plus size={14} /> Assign Menu Item
          </button>
        )}
      </div>

      <DataTable
        columns={columns}
        data={outletMenu}
        loading={menuLoading}
        emptyMessage="No menu items assigned to this outlet yet. Click 'Assign Menu Item' to select from central catalog."
        pageSize={10}
      />
    </div>
  );
};
