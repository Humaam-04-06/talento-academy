import { ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import type { Course } from '@/types/catalogue';

interface CourseCardProps {
  course: Course;
}

export function CourseCard({ course }: CourseCardProps) {
  return (
    <Card className="flex h-full flex-col overflow-hidden p-0">
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-olive">
        {course.thumbnail ? (
          <img src={course.thumbnail} alt={course.title} className="absolute inset-0 h-full w-full object-cover object-center" />
        ) : (
          <div className="absolute inset-0 bg-grid opacity-70" />
        )}
        <div className="absolute left-5 top-5 flex flex-wrap gap-2">
          <Badge tone="mint">{course.category}</Badge>
          {course.demo ? <Badge tone="neutral">Demo preview</Badge> : null}
        </div>
        <div className="absolute bottom-4 right-5 font-display text-4xl text-lime/80">
          {course.level.slice(0, 1).toUpperCase()}
        </div>
      </div>
      <div className="flex flex-1 flex-col p-6">
        <h3 className="font-display text-2xl text-warm">{course.title}</h3>
        <p className="mt-3 line-clamp-3 text-sm text-muted">{course.description}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          {course.outcomes.slice(0, 3).map((topic) => (
            <span key={topic} className="rounded-full border border-line px-3 py-1 text-xs text-muted">
              {topic}
            </span>
          ))}
        </div>
        <p className="mt-4 text-sm capitalize text-mint">
          {course.level} · {course.duration}
        </p>
        <Link
          to={`/courses/${course.id}`}
          className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-lime hover:text-mint"
        >
          Explore course
          <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    </Card>
  );
}
