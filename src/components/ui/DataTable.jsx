import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';

/** Shared table presentation. Existing columns, row actions and data remain owned by each screen. */
const DataTable = forwardRef(function DataTable({ className = '', children, minWidth = 0, ...props }, ref) {
  const tableRef = useRef(null);
  useImperativeHandle(ref, () => tableRef.current);
  useEffect(() => {
    const table = tableRef.current;
    const headers = [...(table.tHead?.rows?.[0]?.cells || [])];
    const simple = headers.length > 0 && headers.every((cell) => cell.colSpan === 1 && cell.rowSpan === 1);
    table.dataset.responsive = simple ? 'cards' : 'scroll';
    headers.forEach((header) => { if (!header.scope) header.scope = 'col'; });
    if (!simple) return;
    const labels = headers.map((cell) => cell.textContent.replace(/\s+/g, ' ').trim());
    [...table.tBodies].forEach((body) => [...body.rows].forEach((row) => {
      if (row.cells.length !== labels.length) return;
      [...row.cells].forEach((cell, index) => {
        if (!cell.hasAttribute('data-label')) cell.dataset.label = labels[index];
      });
    }));
  }, [children]);
  return <div className="ui-table-scroll" style={{ '--ui-table-min-width': typeof minWidth === 'number' ? `${minWidth}px` : minWidth }}><table {...props} className={`ui-table ${className}`} ref={tableRef}>{children}</table></div>;
});
export default DataTable;
