import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { PageHeader } from '@/components/dashboard/PageHeader';
import { Button } from '@/components/ui/Button';
import { DataTable } from '@/components/ui/DataTable';
import { ErrorState } from '@/components/ui/ErrorState';
import { Modal } from '@/components/ui/Modal';
import { TableSkeleton } from '@/components/ui/TableSkeleton';
import { useAuth } from '@/features/authentication/AuthProvider';
import { fetchMyTeacherBatches } from '@/services/teacherApi';
import { formatClassDays } from '@/data/classDays';
import { formatDate, formatDateTime, recordId } from '@/utils/datetime';
import { batchStatusLabel } from '@/utils/statusLabels';

type TeacherBatch = Awaited<ReturnType<typeof fetchMyTeacherBatches>>[number];

export function TeacherBatchesPage() {
  const { token } = useAuth();
  const [selected, setSelected] = useState<TeacherBatch | null>(null);
  const batchesQuery = useQuery({
    queryKey: ['teacher-batches'],
    queryFn: () => fetchMyTeacherBatches(token),
  });

  return (
    <div>
      <PageHeader
        eyebrow="Teacher"
        title="My Batches"
        description="Batch dates, class time, course duration, and status are listed here. View details for the full schedule."
      />
      {batchesQuery.isLoading ? <TableSkeleton /> : null}
      {batchesQuery.isError ? (
        <ErrorState
          title="Batches could not be loaded"
          description="Only batches belonging to assigned courses are shown."
          onRetry={() => {
            void batchesQuery.refetch();
          }}
        />
      ) : null}
      {batchesQuery.data ? (
        <DataTable
          rows={batchesQuery.data}
          rowKey={(row) => recordId(row) || row.name}
          emptyTitle="No assigned batches"
          emptyDescription="Assigned batches will appear here."
          columns={[
            { key: 'name', header: 'Batch', render: (row) => <span className="font-semibold">{row.name}</span> },
            {
              key: 'course',
              header: 'Course',
              render: (row) => (typeof row.course === 'object' ? row.course?.title ?? '—' : '—'),
            },
            {
              key: 'duration',
              header: 'Course duration',
              render: (row) => (typeof row.course === 'object' ? row.course?.duration ?? '—' : '—'),
            },
            { key: 'start', header: 'Start date', render: (row) => formatDateTime(row.schedule?.startDate) },
            { key: 'end', header: 'End date', render: (row) => formatDate(row.schedule?.endDate) },
            { key: 'time', header: 'Class time', render: (row) => row.schedule?.timeSlot || '—' },
            { key: 'days', header: 'Class days', render: (row) => formatClassDays(row.schedule?.days) },
            { key: 'status', header: 'Status', render: (row) => batchStatusLabel(row.status) },
            {
              key: 'actions',
              header: 'Details',
              render: (row) => (
                <Button size="sm" variant="outline" onClick={() => setSelected(row)}>
                  View details
                </Button>
              ),
            },
          ]}
        />
      ) : null}
      <Modal open={Boolean(selected)} title={selected?.name ?? 'Batch details'} onClose={() => setSelected(null)}>
        {selected ? (
          <dl className="grid gap-3 text-sm text-muted">
            <div>Course: {typeof selected.course === 'object' ? selected.course?.title : '—'}</div>
            <div>Course duration: {typeof selected.course === 'object' ? selected.course?.duration ?? '—' : '—'}</div>
            <div>Level: {typeof selected.course === 'object' ? selected.course?.level ?? '—' : '—'}</div>
            <div>Start: {formatDateTime(selected.schedule?.startDate)}</div>
            <div>End: {formatDateTime(selected.schedule?.endDate)}</div>
            <div>Class time: {selected.schedule?.timeSlot || '—'}</div>
            <div>Class days: {formatClassDays(selected.schedule?.days)}</div>
            <div>Status: {batchStatusLabel(selected.status)}</div>
            <div>Students: {selected.enrolledStudents?.length ?? 0}</div>
          </dl>
        ) : null}
      </Modal>
    </div>
  );
}
