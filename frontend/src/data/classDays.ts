export const CLASS_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

export function formatClassDays(days?: string[] | null): string {
  if (!days || days.length === 0) return '—';
  return days.join(', ');
}
