import React, { useState, useMemo } from 'react';
import {
  useGetMasterMenuQuery,
  useCreateMasterMenuItemMutation
} from '../../store/api/apiSlice';
import { useAuth } from '../../context/AuthContext';
import { Plus, Search, CheckCircle2, AlertCircle } from 'lucide-react';
import { CreateMasterItemModal } from './components/CreateMasterItemModal';
import { MasterCatalogTable } from './components/MasterCatalogTable';

export const MasterCatalogPage = () => {
  const { isHqAdmin } = useAuth();
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  // Search & Filter
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');

  const { data: menuData, isLoading, error: queryError } = useGetMasterMenuQuery({
    page,
    limit,
    category: categoryFilter !== 'ALL' ? categoryFilter : undefined,
    search: search.trim() || undefined
  });
  const [createMasterMenuItem, { isLoading: submitting }] = useCreateMasterMenuItemMutation();

  const items = menuData?.data || [];

  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Modal
  const [showModal, setShowModal] = useState(false);
  const [sku, setSku] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Food');
  const [basePrice, setBasePrice] = useState('');
  const [description, setDescription] = useState('');

  const categories = useMemo(() => {
    const defaultCats = ['ALL', 'Food', 'Beverage', 'Dessert', 'Sides'];
    const itemCats = items.map((i) => i.category).filter(Boolean);
    return Array.from(new Set([...defaultCats, ...itemCats]));
  }, [items]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const res = await createMasterMenuItem({
        sku: sku.trim().toUpperCase(),
        name: name.trim(),
        category: category.trim(),
        basePrice: parseFloat(basePrice),
        description: description.trim() || undefined
      }).unwrap();

      setSuccessMsg(`Master item '${res?.data?.name || name}' created!`);
      setShowModal(false);
      setSku('');
      setName('');
      setBasePrice('');
      setDescription('');
    } catch (err) {
      setError(err?.data?.message || err?.message || 'Failed to create master menu item');
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
        <div>
          <h2 className="page-title">Central Master Catalog</h2>
          <p className="page-subtitle">
            Universal catalog of F&amp;B items with global default base prices and SKUs.
          </p>
        </div>

        <div>
          {isHqAdmin && (
            <button className="btn btn-primary btn-sm" onClick={() => setShowModal(true)}>
              <Plus size={14} /> Create Master Item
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
          <span>{error || queryError?.data?.message || 'Failed to load master catalog'}</span>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div style={{
        display: 'flex',
        gap: '0.75rem',
        alignItems: 'center',
        background: '#ffffff',
        padding: '0.75rem 1rem',
        border: '1px solid var(--border-light)',
        borderRadius: 'var(--radius-md)',
        marginBottom: '1rem'
      }}>
        <div style={{ position: 'relative', flex: 1 }}>
          <input
            type="text"
            className="form-input"
            placeholder="Search items by SKU or Name..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            style={{ paddingLeft: '2.25rem' }}
          />
          <Search size={15} color="var(--text-muted)" style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)' }} />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Category:</span>
          <select
            className="form-select"
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
            style={{ width: 'auto', padding: '0.35rem 0.6rem' }}
          >
            {categories.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>

        <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
          Items: <strong className="mono">{menuData?.pagination?.total ?? items.length}</strong>
        </div>
      </div>

      {/* Master Items Table */}
      <MasterCatalogTable
        items={items}
        isLoading={isLoading}
        pagination={menuData?.pagination}
        onPageChange={(p) => setPage(p)}
        onPageSizeChange={(s) => {
          setLimit(s);
          setPage(1);
        }}
      />

      {/* Create Master Item Modal */}
      <CreateMasterItemModal
        show={showModal}
        onClose={() => setShowModal(false)}
        onSubmit={handleCreate}
        submitting={submitting}
        sku={sku}
        setSku={setSku}
        name={name}
        setName={setName}
        category={category}
        setCategory={setCategory}
        basePrice={basePrice}
        setBasePrice={setBasePrice}
        description={description}
        setDescription={setDescription}
      />
    </div>
  );
};
