import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  useGetOutletsQuery,
  useGetOutletInventoryQuery,
  useGetOutletMenuQuery,
  useGetMasterMenuQuery,
  useUpdateStockMutation,
  useAssignMenuItemToOutletMutation
} from '../../store/api/apiSlice';
import { useAuth } from '../../context/AuthContext';
import { OutletSelector } from '../../components/common/OutletSelector';
import { Plus, CheckCircle, AlertCircle } from 'lucide-react';
import { RestockModal } from './components/RestockModal';
import { AddStockModal } from './components/AddStockModal';
import { InventoryTable } from './components/InventoryTable';

export const InventoryPage = ({ initialOutletId }) => {
  const [searchParams] = useSearchParams();
  const queryOutletId = searchParams.get('outletId') ? parseInt(searchParams.get('outletId'), 10) : null;
  const effectiveOutletId = initialOutletId || queryOutletId;

  const { user, isHqAdmin } = useAuth();
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const { data: outletsData } = useGetOutletsQuery({ all: true });
  const outlets = outletsData?.data || [];

  const [selectedOutletId, setSelectedOutletId] = useState(
    user?.outletId || effectiveOutletId || 1
  );

  useEffect(() => {
    if (effectiveOutletId) {
      setSelectedOutletId(effectiveOutletId);
      setPage(1);
    } else if (isHqAdmin && outlets.length > 0 && !selectedOutletId) {
      setSelectedOutletId(outlets[0].id);
      setPage(1);
    }
  }, [effectiveOutletId, isHqAdmin, outlets, selectedOutletId]);

  const {
    data: invData,
    isLoading: invLoading,
    error: invError
  } = useGetOutletInventoryQuery(
    { outletId: selectedOutletId, page, limit },
    { skip: !selectedOutletId }
  );

  const {
    data: menuData
  } = useGetOutletMenuQuery(selectedOutletId, { skip: !selectedOutletId });

  const {
    data: masterData
  } = useGetMasterMenuQuery({ all: true });

  const [updateStock, { isLoading: isUpdatingStock }] = useUpdateStockMutation();
  const [assignMenuItem] = useAssignMenuItemToOutletMutation();

  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Existing Item Restock Modal
  const [showRestockModal, setShowRestockModal] = useState(false);
  const [restockItem, setRestockItem] = useState(null);
  const [stockValue, setStockValue] = useState('');
  const [safetyValue, setSafetyValue] = useState('');

  // New Item Stock Modal
  const [showAddStockModal, setShowAddStockModal] = useState(false);
  const [newStockItemId, setNewStockItemId] = useState('');
  const [newStockValue, setNewStockValue] = useState('50');
  const [newSafetyValue, setNewSafetyValue] = useState('10');

  const outletInfo = invData?.data?.outlet;
  const existingInv = invData?.data?.inventory || [];
  const existingMenuIds = new Set(existingInv.map((i) => i.menuItemId));

  // Merge unstocked menu items
  const unstockedMenu = (menuData?.data?.items || [])
    .filter((i) => !existingMenuIds.has(i.menuItemId || i.id))
    .map((i) => ({
      id: `virtual-${i.menuItemId || i.id}`,
      menuItemId: i.menuItemId || i.id,
      name: i.name,
      sku: i.sku,
      category: i.category,
      currentStock: 0,
      safetyStock: 10,
      isUninitialized: true
    }));

  const inventoryList = [...existingInv, ...unstockedMenu];
  const masterCatalog = masterData?.data || [];

  const handleOpenRestock = (item) => {
    setRestockItem(item);
    setStockValue(String(item.currentStock));
    setSafetyValue(String(item.safetyStock));
    setShowRestockModal(true);
  };

  const handleSaveStock = async (e) => {
    e.preventDefault();
    if (!restockItem) return;
    setError('');
    try {
      await updateStock({
        outletId: selectedOutletId,
        menuItemId: restockItem.menuItemId,
        currentStock: parseInt(stockValue, 10),
        safetyStock: parseInt(safetyValue, 10)
      }).unwrap();

      setSuccessMsg(`Inventory updated for '${restockItem.name}'!`);
      setShowRestockModal(false);
      setRestockItem(null);
    } catch (err) {
      setError(err?.data?.message || err?.message || 'Failed to update stock');
    }
  };

  const handleAddNewStock = async (e) => {
    e.preventDefault();
    if (!newStockItemId) return;
    setError('');
    try {
      const mId = parseInt(newStockItemId, 10);
      const selectedMaster = masterCatalog.find((m) => m.id === mId);

      // Auto-assign to outlet menu if not assigned yet
      try {
        await assignMenuItem({
          outletId: selectedOutletId,
          menuItemId: mId,
          isAvailable: true
        }).unwrap();
      } catch {
        // may already be assigned
      }

      await updateStock({
        outletId: selectedOutletId,
        menuItemId: mId,
        currentStock: parseInt(newStockValue, 10),
        safetyStock: parseInt(newSafetyValue, 10)
      }).unwrap();

      setSuccessMsg(`Stock initialized for '${selectedMaster?.name || 'Item'}' (${newStockValue} units)!`);
      setShowAddStockModal(false);
      setNewStockItemId('');
    } catch (err) {
      setError(err?.data?.message || err?.message || 'Failed to initialize stock');
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
        <div>
          <h2 className="page-title">Stock &amp; Inventory Management</h2>
          <p className="page-subtitle">
            Real-time outlet shelf counts, safety buffer thresholds, and stock replenishment.
          </p>
        </div>

        <div>
          <button
            className="btn btn-primary btn-sm"
            onClick={() => {
              setNewStockItemId('');
              setNewStockValue('50');
              setNewSafetyValue('10');
              setShowAddStockModal(true);
            }}
          >
            <Plus size={14} /> Stock New Item
          </button>
        </div>
      </div>

      {successMsg && (
        <div style={{
          background: 'var(--success-bg)',
          color: 'var(--success-text)',
          border: '1px solid var(--success-border)',
          borderRadius: 'var(--radius-sm)',
          padding: '0.65rem 0.85rem',
          fontSize: '0.825rem',
          marginBottom: '1rem',
          display: 'flex',
          alignItems: 'center',
          gap: '0.4rem'
        }}>
          <CheckCircle size={14} />
          <span>{successMsg}</span>
        </div>
      )}

      {(error || invError) && (
        <div style={{
          background: 'var(--danger-bg)',
          color: 'var(--danger-text)',
          border: '1px solid var(--danger-border)',
          borderRadius: 'var(--radius-sm)',
          padding: '0.65rem 0.85rem',
          fontSize: '0.825rem',
          marginBottom: '1rem',
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem'
        }}>
          <AlertCircle size={15} />
          <span>{error || invError?.data?.message || 'Failed to load inventory records'}</span>
        </div>
      )}

      {/* Reusable Outlet Selector Bar */}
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
            Tracked Items: <strong className="mono">{invData?.data?.pagination?.total ?? inventoryList.length}</strong>
          </div>
        }
      />

      {/* Inventory Table */}
      <InventoryTable
        inventoryList={inventoryList}
        invLoading={invLoading}
        onOpenRestock={handleOpenRestock}
        onOpenAddStock={() => {
          setNewStockItemId('');
          setNewStockValue('50');
          setNewSafetyValue('10');
          setShowAddStockModal(true);
        }}
        pagination={invData?.data?.pagination}
        onPageChange={(p) => setPage(p)}
        onPageSizeChange={(s) => {
          setLimit(s);
          setPage(1);
        }}
      />

      {/* Adjust Existing Stock Modal */}
      <RestockModal
        show={showRestockModal}
        onClose={() => setShowRestockModal(false)}
        onSubmit={handleSaveStock}
        isUpdatingStock={isUpdatingStock}
        restockItem={restockItem}
        stockValue={stockValue}
        setStockValue={setStockValue}
        safetyValue={safetyValue}
        setSafetyValue={setSafetyValue}
        outletName={outletInfo?.name || `Outlet #${selectedOutletId}`}
      />

      {/* Stock New Item Modal */}
      <AddStockModal
        show={showAddStockModal}
        onClose={() => setShowAddStockModal(false)}
        onSubmit={handleAddNewStock}
        isUpdatingStock={isUpdatingStock}
        newStockItemId={newStockItemId}
        setNewStockItemId={setNewStockItemId}
        newStockValue={newStockValue}
        setNewStockValue={setNewStockValue}
        newSafetyValue={newSafetyValue}
        setNewSafetyValue={setNewSafetyValue}
        masterCatalog={masterCatalog}
        outletName={outletInfo?.name || `Outlet #${selectedOutletId}`}
      />
    </div>
  );
};
