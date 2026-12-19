import { useParams } from 'react-router-dom';
import { PlaceholderPage } from '@/pages/PlaceholderPage';

export function CourseDetailPage() {
  const { id } = useParams();

  return (
    <PlaceholderPage
      eyebrow="Course detail"
      title={`Course ${id ?? ''}`}
      description="Overview, curriculum, outcomes, and prerequisites will load from the backend later."
    />
  );
}
