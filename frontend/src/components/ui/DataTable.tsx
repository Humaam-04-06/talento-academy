import type { ReactNode } from 'react';
import { EmptyState } from '@/components/ui/EmptyState';

export interface DataTableColumn<T> {
  key: string;
  header: string;
  render: (row: T) => ReactNode;
  className?: string;
}

interface DataTableProps<T> {
  columns: DataTableColumn<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  emptyTitle: string;
  emptyDescription: string;
}

export function DataTable<T>({ columns, rows, rowKey, emptyTitle, emptyDescription }: DataTableProps<T>) {
  if (rows.length === 0) {
    return <EmptyState title={emptyTitle} description={emptyDescription} />;
  }

  return (
    <div className="overflow-x-auto rounded-[28px] border border-line bg-charcoal">
      <table className="min-w-full text-left text-sm">
        <thead className="border-b border-line bg-olive/60 text-xs uppercase tracking-[0.16em] text-muted">
          <tr>
            {columns.map((column) => (
              <th key={column.key} className={`px-4 py-4 font-semibold ${column.className ?? ''}`}>
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={rowKey(row)} className="border-b border-line/70 last:border-b-0">
              {columns.map((column) => (
                <td key={column.key} className={`px-4 py-4 align-middle text-warm ${column.className ?? ''}`}>
                  {column.render(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
