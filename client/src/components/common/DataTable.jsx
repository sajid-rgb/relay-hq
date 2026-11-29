import React, { useState, useMemo, useEffect } from 'react';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';

export const DataTable = ({
  columns = [],
  data = [],
  loading = false,
  emptyMessage = 'No records found.',
  keyExtractor,
  pageSize: initialPageSize = 10,
  pageSizeOptions = [10, 20, 50, 100],
  showPagination = true,
  paginationMode = 'client',
  serverPagination,
  onPageChange,
  onPageSizeChange
}) => {
  const isServer = paginationMode === 'server' || !!onPageChange;

  const [clientPage, setClientPage] = useState(1);
  const [clientPageSize, setClientPageSize] = useState(initialPageSize);

  const currentPage = isServer ? (serverPagination?.page || 1) : clientPage;
  const pageSize = isServer ? (serverPagination?.limit || initialPageSize) : clientPageSize;
  const totalItems = isServer ? (serverPagination?.total ?? data.length) : data.length;
  const totalPages = isServer
    ? (serverPagination?.totalPages ?? Math.max(1, Math.ceil(totalItems / pageSize)))
    : Math.max(1, Math.ceil(totalItems / pageSize));

  useEffect(() => {
    if (!isServer && clientPage > totalPages) {
      setClientPage(1);
    }
  }, [isServer, totalPages, clientPage]);

  const paginatedData = useMemo(() => {
    if (!showPagination) return data;
    if (isServer) return data;
    const start = (clientPage - 1) * clientPageSize;
    return data.slice(start, start + clientPageSize);
  }, [data, clientPage, clientPageSize, showPagination, isServer]);

  const startIndex = totalItems === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const endIndex = Math.min(currentPage * pageSize, totalItems);

  const pageNumbers = useMemo(() => {
    const pages = [];
    const maxVisible = 5;
    let start = Math.max(1, currentPage - 2);
    let end = Math.min(totalPages, start + maxVisible - 1);

    if (end - start + 1 < maxVisible) {
      start = Math.max(1, end - maxVisible + 1);
    }

    for (let i = start; i <= end; i++) {
      pages.push(i);
    }
    return pages;
  }, [currentPage, totalPages]);

  const handlePageChange = (newPage) => {
    if (isServer) {
      onPageChange?.(newPage);
    } else {
      setClientPage(newPage);
    }
  };

  const handlePageSizeChange = (newSize) => {
    if (isServer) {
      onPageSizeChange?.(newSize);
    } else {
      setClientPageSize(newSize);
      setClientPage(1);
    }
  };

  const defaultKeyExtractor = (item, index) => item.id || item.menuItemId || item.outletId || index;
  const getKey = keyExtractor || defaultKeyExtractor;

  return (
    <div className="data-table-container">
      <div className="table-wrapper">
        <table className="data-table">
          <thead>
            <tr>
              {columns.map((col, idx) => (
                <th
                  key={col.key || idx}
                  style={{
                    textAlign: col.align || 'left',
                    width: col.width || 'auto'
                  }}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={columns.length} style={{ textAlign: 'center', padding: '2.5rem', color: 'var(--text-muted)' }}>
                  Loading data, please wait...
                </td>
              </tr>
            ) : data.length === 0 ? (
              <tr>
                <td colSpan={columns.length} style={{ textAlign: 'center', padding: '2.5rem', color: 'var(--text-secondary)' }}>
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              paginatedData.map((item, rowIndex) => (
                <tr key={getKey(item, rowIndex)}>
                  {columns.map((col, colIdx) => (
                    <td
                      key={col.key || colIdx}
                      style={{
                        textAlign: col.align || 'left'
                      }}
                    >
                      {col.render
                        ? col.render(item, (currentPage - 1) * pageSize + rowIndex)
                        : item[col.key] ?? '—'}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {showPagination && totalItems > 0 && (
        <div className="table-pagination">
          <div className="pagination-info">
            <span>
              Showing <strong>{startIndex}</strong> to <strong>{endIndex}</strong> of <strong>{totalItems}</strong> entries
            </span>
            <div className="page-size-selector">
              <span>Show</span>
              <select
                className="form-select"
                value={pageSize}
                onChange={(e) => handlePageSizeChange(Number(e.target.value))}
              >
                {pageSizeOptions.map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
              <span>entries</span>
            </div>
          </div>

          <div className="pagination-controls">
            <button
              type="button"
              className="btn btn-secondary btn-sm pagination-btn"
              onClick={() => handlePageChange(1)}
              disabled={currentPage === 1}
              title="First Page"
            >
              <ChevronsLeft size={16} />
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm pagination-btn"
              onClick={() => handlePageChange(Math.max(1, currentPage - 1))}
              disabled={currentPage === 1}
              title="Previous Page"
            >
              <ChevronLeft size={16} />
            </button>

            {pageNumbers.map((num) => (
              <button
                key={num}
                type="button"
                className={`btn btn-sm pagination-number ${currentPage === num ? 'active' : 'btn-secondary'}`}
                onClick={() => handlePageChange(num)}
              >
                {num}
              </button>
            ))}

            <button
              type="button"
              className="btn btn-secondary btn-sm pagination-btn"
              onClick={() => handlePageChange(Math.min(totalPages, currentPage + 1))}
              disabled={currentPage === totalPages}
              title="Next Page"
            >
              <ChevronRight size={16} />
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm pagination-btn"
              onClick={() => handlePageChange(totalPages)}
              disabled={currentPage === totalPages}
              title="Last Page"
            >
              <ChevronsRight size={16} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
