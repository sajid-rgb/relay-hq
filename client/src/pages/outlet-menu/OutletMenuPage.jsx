import React, { useState, useEffect, useMemo } from 'react';
import {
  useGetOutletsQuery,
  useGetOutletMenuQuery,
  useGetMasterMenuQuery,
  useAssignMenuItemToOutletMutation,
  useRemoveMenuItemFromOutletMutation
} from '../../store/api/apiSlice';
import { useAuth } from '../../context/AuthContext';
import { OutletSelector } from '../../components/common/OutletSelector';
import { DataTable } from '../../components/common/DataTable';
import { Plus, AlertCircle } from 'lucide-react';
import { AssignMasterModal } from './components/AssignMasterModal';
import { EditOverrideModal } from './components/EditOverrideModal';
import { OutletMenuTable } from './components/OutletMenuTable';
import { getUnassignedMenuColumns } from './components/unassignedMenuColumns';

export const OutletMenuPage = () => {
  const { isHqAdmin, user } = useAuth();
  const { data: outletsData } = useGetOutletsQuery({ all: true });
  const outlets = outletsData?.data || [];

  const [selectedOutletId, setSelectedOutletId] = useState(user?.outletId || 1);

  useEffect(() => {
    if (isHqAdmin && outlets.length > 0 && !selectedOutletId) {
      setSelectedOutletId(outlets[0].id);
    }
  }, [isHqAdmin, outlets, selectedOutletId]);

  const {
    data: menuData,
    isLoading: menuLoading,
    error: menuError
  } = useGetOutletMenuQuery(selectedOutletId, { skip: !selectedOutletId });

  const {
    data: masterData
  } = useGetMasterMenuQuery({ all: true });

  const [assignMenuItem, { isLoading: isAssigning }] = useAssignMenuItemToOutletMutation();
  const [removeMenuItem, { isLoading: isRemoving }] = useRemoveMenuItemFromOutletMutation();

  const outletMenu = menuData?.data?.items || [];
  const masterItems = masterData?.data || [];

  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [showAssignModal, setShowAssignModal] = useState(false);
  const [assignItemId, setAssignItemId] = useState('');
  const [assignOverridePrice, setAssignOverridePrice] = useState('');

  const [editingItem, setEditingItem] = useState(null);
  const [editPrice, setEditPrice] = useState('');

  const handleAssignItem = async (e) => {
    e.preventDefault();
    if (!assignItemId) return;
    setError('');
    try {
      const payload = {
        menuItemId: parseInt(assignItemId, 10),
        overridePrice: assignOverridePrice !== '' ? parseFloat(assignOverridePrice) : null,
        isAvailable: true
      };
      await assignMenuItem({ outletId: selectedOutletId, ...payload }).unwrap();
      setSuccessMsg('Menu item assigned with effective pricing!');
      setShowAssignModal(false);
      setAssignItemId('');
      setAssignOverridePrice('');
    } catch (err) {
      setError(err?.data?.message || err?.message || 'Failed to assign item');
    }
  };

  const handleSaveOverride = async (e) => {
    e.preventDefault();
    if (!editingItem) return;
    setError('');
    try {
      const payload = {
        menuItemId: editingItem.menuItemId,
        overridePrice: editPrice !== '' ? parseFloat(editPrice) : null,
        isAvailable: editingItem.isAvailable
      };
      await assignMenuItem({ outletId: selectedOutletId, ...payload }).unwrap();
      setSuccessMsg(`Price override updated for '${editingItem.name}'!`);
      setEditingItem(null);
      setEditPrice('');
    } catch (err) {
      setError(err?.data?.message || err?.message || 'Failed to update override');
    }
  };

  const handleToggleAvailable = async (item) => {
    setError('');
    try {
      const payload = {
        menuItemId: item.menuItemId,
        overridePrice: item.overridePrice !== null && item.overridePrice !== undefined ? parseFloat(item.overridePrice) : null,
        isAvailable: !item.isAvailable
      };
      await assignMenuItem({ outletId: selectedOutletId, ...payload }).unwrap();
      setSuccessMsg(`Availability updated for '${item.name}'`);
    } catch (err) {
      setError(err?.data?.message || err?.message || 'Failed to toggle availability');
    }
  };

  const handleUnassignItem = async (menuItemId, itemName) => {
    if (!window.confirm(`Unassign '${itemName}' from this outlet? It will no longer appear on POS registers.`)) {
      return;
    }
    setError('');
    try {
      await removeMenuItem({ outletId: selectedOutletId, menuItemId }).unwrap();
      setSuccessMsg(`Unassigned '${itemName}' from outlet.`);
    } catch (err) {
      setError(err?.data?.message || err?.message || 'Failed to unassign item');
    }
  };

  const assignedIds = new Set(outletMenu.map((i) => i.menuItemId));
  const availableToAssign = masterItems.filter((i) => !assignedIds.has(i.id));

  const unassignedColumns = useMemo(
    () =>
      getUnassignedMenuColumns({
        isHqAdmin,
        onAssign: (item) => {
          setAssignItemId(String(item.id));
          setShowAssignModal(true);
        }
      }),
    [isHqAdmin]
  );

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
        <div>
          <h2 className="page-title">Outlet Menu &amp; Price Overrides</h2>
          <p className="page-subtitle">
            Configure assigned items, custom pricing tiers, and active sales availability.
          </p>
        </div>

        {isHqAdmin && (
          <button className="btn btn-primary btn-sm" onClick={() => setShowAssignModal(true)}>
            <Plus size={14} /> Assign Master Item
          </button>
        )}
      </div>

      {successMsg && (
        <div style={{
          background: 'var(--success-bg)',
          color: 'var(--success-text)',
          border: '1px solid var(--success-border)',
          borderRadius: 'var(--radius-sm)',
          padding: '0.65rem 0.85rem',
          fontSize: '0.85rem',
          marginBottom: '1rem'
        }}>
          {successMsg}
        </div>
      )}

      {(error || menuError) && (
        <div style={{
          background: 'var(--danger-bg)',
          color: 'var(--danger-text)',
          border: '1px solid var(--danger-border)',
          borderRadius: 'var(--radius-sm)',
          padding: '0.65rem 0.85rem',
          fontSize: '0.85rem',
          marginBottom: '1rem',
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem'
        }}>
          <AlertCircle size={15} />
          <span>{error || menuError?.data?.message || 'Failed to load outlet menu'}</span>
        </div>
      )}

      <OutletSelector
        outlets={outlets}
        selectedOutletId={selectedOutletId}
        onChange={setSelectedOutletId}
        isHqAdmin={isHqAdmin}
        label="Selected Store:"
        rightContent={
          <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            Assigned Items: <strong>{outletMenu.length}</strong>
          </div>
        }
      />

      {/* Assigned Items Table */}
      <OutletMenuTable
        outletMenu={outletMenu}
        menuLoading={menuLoading}
        isHqAdmin={isHqAdmin}
        isRemoving={isRemoving}
        onToggleAvailable={handleToggleAvailable}
        onEditOverride={(item) => {
          setEditingItem(item);
          setEditPrice(item.overridePrice !== null && item.overridePrice !== undefined ? String(item.overridePrice) : '');
        }}
        onUnassign={handleUnassignItem}
        onOpenAssign={() => setShowAssignModal(true)}
      />

      {isHqAdmin && availableToAssign.length > 0 && (
        <div className="card" style={{ marginTop: '1.5rem' }}>
          <div className="card-header">
            <div>
              <h3 className="card-title" style={{ fontSize: '0.95rem' }}>
                Unassigned Master Catalog Items ({availableToAssign.length})
              </h3>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.15rem' }}>
                These items exist in the Central Master Catalog but are not yet assigned to this outlet.
              </p>
            </div>
          </div>

          <DataTable
            columns={unassignedColumns}
            data={availableToAssign}
            pageSize={10}
          />
        </div>
      )}

      <AssignMasterModal
        show={showAssignModal}
        onClose={() => setShowAssignModal(false)}
        onSubmit={handleAssignItem}
        isAssigning={isAssigning}
        assignItemId={assignItemId}
        setAssignItemId={setAssignItemId}
        assignOverridePrice={assignOverridePrice}
        setAssignOverridePrice={setAssignOverridePrice}
        availableToAssign={availableToAssign}
      />

      <EditOverrideModal
        editingItem={editingItem}
        onClose={() => setEditingItem(null)}
        onSubmit={handleSaveOverride}
        isSaving={isAssigning}
        editPrice={editPrice}
        setEditPrice={setEditPrice}
      />
    </div>
  );
};
