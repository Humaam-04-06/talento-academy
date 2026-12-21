export function batchStatusLabel(status?: string): string {
  switch (status) {
    case 'UNDER_REGISTRATION':
    case 'UPCOMING':
      return 'Under registration';
    case 'STARTED':
    case 'ACTIVE':
      return 'Started';
    case 'ENDED':
    case 'COMPLETED':
      return 'Ended';
    case 'CANCELLED':
      return 'Cancelled';
    default:
      return status?.replaceAll('_', ' ') ?? '—';
  }
}

export function courseStatusLabel(status?: string): string {
  switch (status) {
    case 'DRAFT':
      return 'Draft';
    case 'PUBLISHED':
      return 'Active';
    case 'CLOSED':
      return 'Closed';
    case 'ARCHIVED':
      return 'Archived';
    default:
      return status ?? 'Draft';
  }
}

export function admissionStatusLabel(status?: string): string {
  return status?.replaceAll('_', ' ') ?? '—';
}

export function studentCourseStatusLabel(status?: string): string {
  switch (status) {
    case 'ACTIVE':
      return 'In progress';
    case 'COMPLETED':
      return 'Completed';
    case 'PENDING':
    case 'PENDING_REVIEW':
    case 'UNDER_REVIEW':
    case 'MORE_INFO_REQUIRED':
      return 'Pending';
    case 'REJECTED':
    case 'DROPPED':
      return 'Rejected';
    default:
      return status?.replaceAll('_', ' ') ?? 'Pending';
  }
}
