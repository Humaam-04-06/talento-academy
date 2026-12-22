import type { ReactNode } from 'react';
import { EmptyState } from '@/components/ui/EmptyState';
import { TableSkeleton } from '@/components/ui/TableSkeleton';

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
  loading?: boolean;
}

export function DataTable<T>({
  columns,
  rows,
  rowKey,
  emptyTitle,
  emptyDescription,
  loading = false,
}: DataTableProps<T>) {
  if (loading) {
    return <TableSkeleton />;
  }

  if (rows.length === 0) {
    return <EmptyState title={emptyTitle} description={emptyDescription} />;
  }

  return (
    <>
      <div className="hidden overflow-hidden rounded-[28px] border border-line bg-charcoal shadow-[0_16px_40px_rgba(0,0,0,0.18)] md:block">
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="sticky top-0 border-b border-line bg-[#20241c] text-[11px] uppercase tracking-[0.16em] text-muted">
              <tr>
                {columns.map((column) => (
                  <th key={column.key} className={`px-5 py-4 font-semibold ${column.className ?? ''}`}>
                    {column.header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={rowKey(row)} className="border-b border-line/70 transition last:border-b-0 hover:bg-olive/35">
                  {columns.map((column) => (
                    <td key={column.key} className={`px-5 py-4 align-middle text-warm ${column.className ?? ''}`}>
                      {column.render(row)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid gap-3 md:hidden">
        {rows.map((row) => (
          <article key={rowKey(row)} className="rounded-[24px] border border-line bg-charcoal p-4">
            <div className="grid gap-3">
              {columns.map((column) => (
                <div key={column.key} className="grid gap-1">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">{column.header}</p>
                  <div className="text-sm text-warm">{column.render(row)}</div>
                </div>
              ))}
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
