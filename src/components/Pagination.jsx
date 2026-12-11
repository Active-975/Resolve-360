export default function Pagination({ page, pageCount, totalItems, pageSize = 10, onPageChange, label = "complaints" }) {
  if (totalItems <= pageSize) return null;

  const firstItem = (page - 1) * pageSize + 1;
  const lastItem = Math.min(page * pageSize, totalItems);

  return (
    <nav className="pagination" aria-label={`${label} pages`}>
      <span className="pagination-summary">Showing {firstItem}–{lastItem} of {totalItems}</span>
      <div className="pagination-controls">
        <button type="button" onClick={() => onPageChange(page - 1)} disabled={page <= 1} aria-label="Previous page">Previous</button>
        <span aria-live="polite">Page {page} of {pageCount}</span>
        <button type="button" onClick={() => onPageChange(page + 1)} disabled={page >= pageCount} aria-label="Next page">Next</button>
      </div>
    </nav>
  );
}
