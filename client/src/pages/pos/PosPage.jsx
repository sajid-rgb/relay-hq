import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  useGetOutletsQuery,
  useGetOutletMenuQuery,
  useGetOutletInventoryQuery,
  useCreateOrderMutation
} from '../../store/api/apiSlice';
import { useAuth } from '../../context/AuthContext';
import { ReceiptModal } from '../../components/common/ReceiptModal';
import { OutletSelector } from '../../components/common/OutletSelector';
import { Card } from '../../components/common/Card';
import { PosItemCard } from './components/PosItemCard';
import { PosCart } from './components/PosCart';
import {
  Search,
  AlertCircle,
  Store,
  ChevronsLeft,
  ChevronLeft,
  ChevronRight,
  ChevronsRight
} from 'lucide-react';

export const PosPage = ({ initialOutletId }) => {
  const [searchParams] = useSearchParams();
  const queryOutletId = searchParams.get('outletId') ? parseInt(searchParams.get('outletId'), 10) : null;
  const effectiveOutletId = initialOutletId || queryOutletId;

  const { user, isHqAdmin } = useAuth();
  const { data: outletsData } = useGetOutletsQuery({ all: true });
  const outlets = outletsData?.data || [];

  const [selectedOutletId, setSelectedOutletId] = useState(
    user?.outletId || effectiveOutletId || 1
  );

  useEffect(() => {
    if (!isHqAdmin && user?.outletId) {
      setSelectedOutletId(user.outletId);
    } else if (effectiveOutletId) {
      setSelectedOutletId(effectiveOutletId);
    } else if (outlets.length > 0 && !selectedOutletId) {
      setSelectedOutletId(outlets[0].id);
    }
  }, [isHqAdmin, user, effectiveOutletId, outlets, selectedOutletId]);

  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const pageSizeOptions = [10, 20, 30, 50];

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    setCurrentPage(1);
  }, [selectedCategory, debouncedSearch, selectedOutletId]);

  const {
    data: menuData,
    isLoading: menuLoading,
    error: menuError
  } = useGetOutletMenuQuery(
    {
      outletId: selectedOutletId,
      search: debouncedSearch,
      category: selectedCategory,
      page: currentPage,
      limit: pageSize,
      availableOnly: true
    },
    { skip: !selectedOutletId }
  );

  const {
    data: invData,
    isLoading: invLoading
  } = useGetOutletInventoryQuery({ outletId: selectedOutletId, all: true }, { skip: !selectedOutletId });

  const [createOrder, { isLoading: checkoutLoading }] = useCreateOrderMutation();

  const menuItems = menuData?.data?.items || [];
  const serverCategories = menuData?.data?.categories || [];
  const pagination = menuData?.data?.pagination || {
    total: menuData?.data?.menuItemCount || menuItems.length,
    totalPages: 1
  };
  const totalItems = pagination.total ?? menuItems.length;
  const totalPages = pagination.totalPages ?? 1;
  const safeCurrentPage = Math.min(currentPage, totalPages || 1);
  const startIndex = (safeCurrentPage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, totalItems);

  const inventoryList = invData?.data?.inventory || [];

  const inventoryMap = useMemo(() => {
    const map = {};
    inventoryList.forEach((item) => {
      map[item.menuItemId] = item.currentStock;
    });
    return map;
  }, [inventoryList]);

  const [errorMsg, setErrorMsg] = useState('');
  const [cart, setCart] = useState([]);
  const [taxRate, setTaxRate] = useState(0.05);
  const [completedOrder, setCompletedOrder] = useState(null);

  const categories = useMemo(() => {
    return serverCategories.length > 0 ? serverCategories : ['ALL'];
  }, [serverCategories]);

  const pageNumbers = useMemo(() => {
    if (totalPages <= 5) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
    if (safeCurrentPage <= 3) {
      return [1, 2, 3, 4, 5];
    }
    if (safeCurrentPage >= totalPages - 2) {
      return [totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
    }
    return [safeCurrentPage - 2, safeCurrentPage - 1, safeCurrentPage, safeCurrentPage + 1, safeCurrentPage + 2];
  }, [totalPages, safeCurrentPage]);

  const addToCart = (item) => {
    setErrorMsg('');
    const stock = inventoryMap[item.menuItemId] ?? 0;
    if (stock <= 0) {
      setErrorMsg(`Item '${item.name}' is out of stock.`);
      return;
    }

    setCart((prev) => {
      const existing = prev.find((c) => c.menuItemId === item.menuItemId);
      if (existing) {
        if (existing.quantity + 1 > stock) {
          setErrorMsg(`Cannot add more '${item.name}'. Only ${stock} units in outlet stock.`);
          return prev;
        }
        return prev.map((c) =>
          c.menuItemId === item.menuItemId
            ? { ...c, quantity: c.quantity + 1 }
            : c
        );
      }
      return [
        ...prev,
        {
          menuItemId: item.menuItemId,
          name: item.name,
          sku: item.sku,
          unitPrice: parseFloat(item.effectivePrice),
          quantity: 1,
          availableStock: stock
        }
      ];
    });
  };

  const updateQuantity = (menuItemId, delta) => {
    setErrorMsg('');
    setCart((prev) => {
      return prev
        .map((item) => {
          if (item.menuItemId === menuItemId) {
            const newQty = item.quantity + delta;
            if (newQty <= 0) return null;
            if (newQty > item.availableStock) {
              setErrorMsg(`Cannot exceed available stock of ${item.availableStock}.`);
              return item;
            }
            return { ...item, quantity: newQty };
          }
          return item;
        })
        .filter(Boolean);
    });
  };

  const removeFromCart = (menuItemId) => {
    setCart((prev) => prev.filter((c) => c.menuItemId !== menuItemId));
  };

  const clearCart = () => {
    setCart([]);
    setErrorMsg('');
  };

  const subtotal = useMemo(() => {
    return cart.reduce((acc, it) => acc + it.unitPrice * it.quantity, 0);
  }, [cart]);

  const taxAmount = useMemo(() => {
    return parseFloat((subtotal * taxRate).toFixed(2));
  }, [subtotal, taxRate]);

  const totalAmount = useMemo(() => {
    return parseFloat((subtotal + taxAmount).toFixed(2));
  }, [subtotal, taxAmount]);

  const handleCheckout = async () => {
    if (cart.length === 0) return;
    setErrorMsg('');

    try {
      const payload = {
        outletId: parseInt(selectedOutletId, 10),
        items: cart.map((c) => ({
          menuItemId: c.menuItemId,
          quantity: c.quantity
        })),
        taxRate,
        paymentMethod: 'CASH'
      };

      const res = await createOrder(payload).unwrap();
      if (res.success && res.data) {
        setCompletedOrder(res.data);
        clearCart();
      }
    } catch (err) {
      setErrorMsg(
        err?.data?.message || err?.message || 'Transaction failed. Check stock availability.'
      );
    }
  };

  const loading = menuLoading || invLoading;

  return (
    <div>
      <OutletSelector
        outlets={outlets}
        selectedOutletId={selectedOutletId}
        onChange={setSelectedOutletId}
        isHqAdmin={isHqAdmin}
        label="Register Store:"
        showCount={false}
        rightContent={
          <div style={{ display: 'flex', gap: '0.35rem', overflowX: 'auto', maxWidth: '100%' }}>
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                className={`btn btn-sm ${selectedCategory === cat ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setSelectedCategory(cat)}
                style={{ padding: '0.25rem 0.6rem', fontSize: '0.75rem' }}
              >
                {cat}
              </button>
            ))}
          </div>
        }
      />

      <div style={{ marginBottom: '1rem' }}>
        <div style={{ position: 'relative', maxWidth: '400px' }}>
          <input
            type="text"
            className="form-input"
            placeholder="Search active menu items by name or SKU..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{ paddingLeft: '2.25rem' }}
          />
          <Search size={15} color="var(--text-muted)" style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)' }} />
        </div>
      </div>

      {(errorMsg || menuError) && (
        <div style={{
          background: 'var(--danger-bg)',
          color: 'var(--danger-text)',
          border: '1px solid var(--danger-border)',
          borderRadius: 'var(--radius-sm)',
          padding: '0.65rem 0.85rem',
          fontSize: '0.825rem',
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
          marginBottom: '1rem'
        }}>
          <AlertCircle size={15} />
          <span>{errorMsg || menuError?.data?.message || 'Error communicating with server'}</span>
        </div>
      )}

      <div className="pos-layout">
        <Card
          className="pos-catalog"
          title="Store Menu Catalog"
          icon={<Store size={18} color="var(--primary)" />}
          badge={
            <span className="badge badge-neutral" style={{ marginLeft: '0.2rem' }}>
              {totalItems} {totalItems === 1 ? 'item' : 'items'}
            </span>
          }
          actions={
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
              <span>Category: <strong>{selectedCategory}</strong></span>
              {totalPages > 1 && (
                <span className="badge badge-neutral">Page {safeCurrentPage} of {totalPages}</span>
              )}
            </div>
          }
          noPadding
          bodyStyle={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}
          footer={
            <div className="table-pagination" style={{ borderTop: 'none', padding: '0.65rem 1rem' }}>
              <div className="pagination-info">
                <span>
                  Showing <strong>{totalItems === 0 ? 0 : startIndex + 1}</strong> to <strong>{endIndex}</strong> of <strong>{totalItems}</strong> items
                </span>
                <div className="page-size-selector">
                  <span>Show</span>
                  <select
                    className="form-select"
                    value={pageSize}
                    onChange={(e) => {
                      setPageSize(Number(e.target.value));
                      setCurrentPage(1);
                    }}
                  >
                    {pageSizeOptions.map((size) => (
                      <option key={size} value={size}>
                        {size}
                      </option>
                    ))}
                  </select>
                  <span>per page</span>
                </div>
              </div>

              {totalPages > 1 && (
                <div className="pagination-controls">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm pagination-btn"
                    onClick={() => setCurrentPage(1)}
                    disabled={safeCurrentPage === 1}
                    title="First Page"
                  >
                    <ChevronsLeft size={16} />
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm pagination-btn"
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={safeCurrentPage === 1}
                    title="Previous Page"
                  >
                    <ChevronLeft size={16} />
                  </button>

                  {pageNumbers.map((num) => (
                    <button
                      key={num}
                      type="button"
                      className={`btn btn-sm pagination-number ${safeCurrentPage === num ? 'active btn-primary' : 'btn-secondary'}`}
                      onClick={() => setCurrentPage(num)}
                    >
                      {num}
                    </button>
                  ))}

                  <button
                    type="button"
                    className="btn btn-secondary btn-sm pagination-btn"
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    disabled={safeCurrentPage === totalPages}
                    title="Next Page"
                  >
                    <ChevronRight size={16} />
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm pagination-btn"
                    onClick={() => setCurrentPage(totalPages)}
                    disabled={safeCurrentPage === totalPages}
                    title="Last Page"
                  >
                    <ChevronsRight size={16} />
                  </button>
                </div>
              )}
            </div>
          }
        >
          {loading ? (
            <div style={{ textAlign: 'center', padding: '3.5rem 1rem', color: 'var(--text-muted)' }}>
              Loading assigned store menu &amp; stock levels...
            </div>
          ) : menuItems.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '3.5rem 1rem', color: 'var(--text-muted)' }}>
              <div style={{ fontWeight: '600', color: 'var(--text-primary)', marginBottom: '0.25rem' }}>No menu items found</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                No items match your active search or category filter.
              </div>
            </div>
          ) : (
            <div className="pos-grid" style={{ padding: '0.85rem' }}>
              {menuItems.map((item) => (
                <PosItemCard
                  key={item.id || item.menuItemId}
                  item={item}
                  stock={inventoryMap[item.menuItemId] ?? item.currentStock ?? 0}
                  onAddToCart={addToCart}
                />
              ))}
            </div>
          )}
        </Card>

        <PosCart
          cart={cart}
          updateQuantity={updateQuantity}
          removeFromCart={removeFromCart}
          clearCart={clearCart}
          subtotal={subtotal}
          taxRate={taxRate}
          setTaxRate={setTaxRate}
          taxAmount={taxAmount}
          totalAmount={totalAmount}
          handleCheckout={handleCheckout}
          checkoutLoading={checkoutLoading}
          isHqAdmin={isHqAdmin}
        />
      </div>

      {completedOrder && (
        <ReceiptModal
          order={completedOrder}
          onClose={() => setCompletedOrder(null)}
        />
      )}
    </div>
  );
};
