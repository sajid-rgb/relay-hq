import React, { useState } from 'react';
import {
  useGetOutletsQuery,
  useCreateOutletMutation,
  useUpdateOutletMutation
} from '../../store/api/apiSlice';
import { useAuth } from '../../context/AuthContext';
import { Plus, CheckCircle2, AlertCircle } from 'lucide-react';
import { CreateOutletModal } from './components/CreateOutletModal';
import { EditOutletModal } from './components/EditOutletModal';
import { OutletsTable } from './components/OutletsTable';

export const OutletsPage = () => {
  const { isHqAdmin } = useAuth();
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const { data: outletsData, isLoading, error: queryError } = useGetOutletsQuery({ page, limit });
  const [createOutlet, { isLoading: isCreating }] = useCreateOutletMutation();
  const [updateOutlet, { isLoading: isUpdating }] = useUpdateOutletMutation();

  const outlets = outletsData?.data || [];

  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingOutlet, setEditingOutlet] = useState(null);

  const [newCode, setNewCode] = useState('');
  const [newName, setNewName] = useState('');
  const [newAddress, setNewAddress] = useState('');

  const handleCreateOutlet = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const res = await createOutlet({
        code: newCode.trim(),
        name: newName.trim(),
        address: newAddress.trim() || undefined
      }).unwrap();

      setSuccessMsg(`Outlet '${res?.data?.name || newName}' registered successfully!`);
      setShowCreateModal(false);
      setNewCode('');
      setNewName('');
      setNewAddress('');
    } catch (err) {
      setError(err?.data?.message || err?.message || 'Failed to create outlet');
    }
  };

  const handleUpdateOutlet = async (e) => {
    e.preventDefault();
    if (!editingOutlet) return;
    setError('');
    try {
      await updateOutlet({
        id: editingOutlet.id,
        name: editingOutlet.name,
        address: editingOutlet.address,
        isActive: editingOutlet.isActive
      }).unwrap();

      setSuccessMsg(`Outlet '${editingOutlet.name}' updated!`);
      setEditingOutlet(null);
    } catch (err) {
      setError(err?.data?.message || err?.message || 'Failed to update outlet');
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
        <div>
          <h2 className="page-title">Outlets Directory</h2>
          <p className="page-subtitle">
            Manage physical and kiosk locations, address metadata, and active store status.
          </p>
        </div>

        <div>
          {isHqAdmin && (
            <button className="btn btn-primary btn-sm" onClick={() => setShowCreateModal(true)}>
              <Plus size={14} /> Register Outlet
            </button>
          )}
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
          gap: '0.5rem'
        }}>
          <CheckCircle2 size={15} />
          <span>{successMsg}</span>
        </div>
      )}

      {(error || queryError) && (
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
          <span>{error || queryError?.data?.message || 'Failed to load outlets'}</span>
        </div>
      )}

      <OutletsTable
        outlets={outlets}
        isLoading={isLoading}
        isHqAdmin={isHqAdmin}
        onEdit={(outlet) => setEditingOutlet(outlet)}
        pagination={outletsData?.pagination}
        onPageChange={(p) => setPage(p)}
        onPageSizeChange={(s) => {
          setLimit(s);
          setPage(1);
        }}
      />

      {/* Register Outlet Modal */}
      <CreateOutletModal
        show={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onSubmit={handleCreateOutlet}
        isCreating={isCreating}
        code={newCode}
        setCode={setNewCode}
        name={newName}
        setName={setNewName}
        address={newAddress}
        setAddress={setNewAddress}
      />

      <EditOutletModal
        editingOutlet={editingOutlet}
        onClose={() => setEditingOutlet(null)}
        onSubmit={handleUpdateOutlet}
        isUpdating={isUpdating}
        setEditingOutlet={setEditingOutlet}
      />
    </div>
  );
};
