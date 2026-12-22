import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { PageHeader } from '@/components/dashboard/PageHeader';
import { DataTable } from '@/components/ui/DataTable';
import { ErrorState } from '@/components/ui/ErrorState';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { TableSkeleton } from '@/components/ui/TableSkeleton';
import { Textarea } from '@/components/ui/Textarea';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/features/authentication/AuthProvider';
import { useToast } from '@/features/feedback/ToastProvider';
import { errorMessage } from '@/utils/errors';
import type { AdmissionStatus } from '@/features/admissions/types';
import { fetchAdminAdmissions, updateAdmissionStatus, type AdminAdmissionRecord } from '@/services/admissionApi';
import { formatDateTime } from '@/utils/datetime';
import { admissionStatusLabel } from '@/utils/statusLabels';
import { validateLength } from '@/utils/validation';

const statuses: AdmissionStatus[] = [
  'PENDING_REVIEW',
  'UNDER_REVIEW',
  'APPROVED',
  'REJECTED',
  'MORE_INFO_REQUIRED',
];

function applicationId(application: AdminAdmissionRecord): string {
  return application._id ?? application.id ?? application.applicationId;
}

export function AdminAdmissionsPage() {
  const { token } = useAuth();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState('');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<AdminAdmissionRecord | null>(null);
  const [notes, setNotes] = useState('');
  const [notesError, setNotesError] = useState<string>();

  const admissionsQuery = useQuery({
    queryKey: ['admin-admissions', filter],
    queryFn: () => fetchAdminAdmissions(token, filter || undefined),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status, reviewNotes }: { id: string; status: AdmissionStatus; reviewNotes?: string }) =>
      updateAdmissionStatus(id, { status, reviewNotes }, token),
    onSuccess: async () => {
      toast.success('Admission updated', 'The application status and notes were saved.');
      await queryClient.invalidateQueries({ queryKey: ['admin-admissions'] });
    },
    onError: (error) => toast.error('Admission could not be updated', errorMessage(error, 'Status update failed.')),
  });

  const rows = useMemo(() => {
    const query = search.trim().toLowerCase();
    const applications = admissionsQuery.data ?? [];
    if (!query) return applications;
    return applications.filter((application) => {
      const name = application.applicantSnapshot?.fullName ?? '';
      const email = application.applicantSnapshot?.email ?? '';
      const userEmail = typeof application.user === 'object' ? application.user?.email ?? '' : '';
      return `${name} ${email} ${userEmail}`.toLowerCase().includes(query);
    });
  }, [admissionsQuery.data, search]);

  return (
    <div>
      <PageHeader
        eyebrow="Admin"
        title="Student admissions"
        description="Applications appear in a data table. Change status from the Status column dropdown."
      />
      <div className="mb-6 grid gap-4 md:grid-cols-2">
        <Input
          label="Search by contact name or Gmail"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search name or email"
        />
        <Select
          label="Filter by status"
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
          options={[{ label: 'All statuses', value: '' }, ...statuses.map((status) => ({ label: admissionStatusLabel(status), value: status }))]}
        />
      </div>
      {admissionsQuery.isLoading ? <TableSkeleton /> : null}
      {admissionsQuery.isError ? (
        <ErrorState
          title="Admissions could not be loaded"
          description="The admin admissions API did not return records."
          onRetry={() => {
            void admissionsQuery.refetch();
          }}
        />
      ) : null}
      {admissionsQuery.data ? (
        <DataTable
          rows={rows}
          rowKey={applicationId}
          emptyTitle={search.trim() ? 'No matching applications' : 'No applications'}
          emptyDescription={search.trim() ? 'Try another contact name or Gmail address.' : 'Submitted student applications will appear here.'}
          columns={[
            {
              key: 'application',
              header: 'Application',
              render: (row) => (
                <div>
                  <p className="font-semibold text-lime">{row.applicationId}</p>
                  <p className="text-xs text-muted">{formatDateTime(row.createdAt)}</p>
                </div>
              ),
            },
            {
              key: 'student',
              header: 'Student',
              render: (row) => (
                <div>
                  <p>{row.applicantSnapshot?.fullName ?? 'Applicant'}</p>
                  <p className="text-xs text-muted">{row.applicantSnapshot?.email}</p>
                </div>
              ),
            },
            {
              key: 'contact',
              header: 'Contact',
              render: (row) => (
                <div>
                  <p>{row.applicantSnapshot?.mobile ?? '—'}</p>
                  <p className="text-xs text-muted">{row.applicantSnapshot?.city ?? '—'}</p>
                </div>
              ),
            },
            {
              key: 'course',
              header: 'Course',
              render: (row) => (typeof row.course === 'object' ? row.course?.title ?? '—' : '—'),
            },
            {
              key: 'status',
              header: 'Status',
              render: (row) => {
                const id = applicationId(row);
                return (
                  <select
                    aria-label={`Status for ${row.applicantSnapshot?.fullName ?? row.applicationId}`}
                    className="h-10 rounded-xl border border-line bg-olive/70 px-3 text-sm text-warm"
                    value={row.status}
                    disabled={statusMutation.isPending}
                    onChange={(event) =>
                      statusMutation.mutate({ id, status: event.target.value as AdmissionStatus, reviewNotes: row.reviewNotes })
                    }
                  >
                    {statuses.map((status) => (
                      <option key={status} value={status}>
                        {admissionStatusLabel(status)}
                      </option>
                    ))}
                  </select>
                );
              },
            },
            {
              key: 'actions',
              header: 'Details',
              render: (row) => (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setSelected(row);
                    setNotes(row.reviewNotes ?? '');
                  }}
                >
                  View
                </Button>
              ),
            },
          ]}
        />
      ) : null}
      <Modal
        open={Boolean(selected)}
        title={selected?.applicantSnapshot?.fullName ?? 'Application'}
        onClose={() => setSelected(null)}
      >
        {selected ? (
          <div className="grid gap-3 text-sm text-muted">
            <p>Application: {selected.applicationId}</p>
            <p>Email: {selected.applicantSnapshot?.email ?? '—'}</p>
            <p>Education: {selected.applicantSnapshot?.educationLevel ?? '—'}</p>
            <p>Institution: {selected.applicantSnapshot?.institutionName ?? '—'}</p>
            <Textarea
              label="Review notes"
              value={notes}
              error={notesError}
              onChange={(event) => {
                setNotes(event.target.value);
                setNotesError(undefined);
              }}
            />
            <Button
              loading={statusMutation.isPending}
              onClick={() => {
                const error = notes.trim()
                  ? validateLength(notes, 5, 2000, 'Enter review notes of at least 5 characters.', 'Review notes cannot exceed 2000 characters.')
                  : undefined;
                if (error) {
                  setNotesError(error);
                  return;
                }
                statusMutation.mutate(
                  { id: applicationId(selected), status: selected.status, reviewNotes: notes },
                  { onSuccess: () => setSelected(null) }
                );
              }}
            >
              Save notes
            </Button>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
