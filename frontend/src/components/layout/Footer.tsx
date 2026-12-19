import { Link } from 'react-router-dom';
import { Container } from '@/components/ui/Container';

export function Footer() {
  return (
    <footer className="border-t border-line bg-charcoal">
      <Container className="grid gap-10 py-14 md:grid-cols-2 xl:grid-cols-4">
        <div>
          <p className="font-display text-2xl">Talento Academy</p>
          <p className="mt-3 max-w-sm text-sm text-muted">
            A student-first technology academy focused on clear courses, practical workshops,
            and guided next steps.
          </p>
        </div>
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-[0.16em] text-mint">Navigate</h2>
          <div className="mt-4 grid gap-2 text-sm text-muted">
            <Link to="/about" className="hover:text-warm">About</Link>
            <Link to="/register" className="hover:text-warm">Register</Link>
            <Link to="/inquiry" className="hover:text-warm">Inquiry</Link>
            <Link to="/admin" className="hover:text-warm">Admin</Link>
          </div>
        </div>
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-[0.16em] text-mint">Learning</h2>
          <div className="mt-4 grid gap-2 text-sm text-muted">
            <Link to="/courses" className="hover:text-warm">Courses</Link>
            <Link to="/workshops" className="hover:text-warm">Workshops</Link>
            <Link to="/mentors" className="hover:text-warm">Mentors</Link>
            <Link to="/ai/course-advisor" className="hover:text-warm">Course Advisor</Link>
          </div>
        </div>
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-[0.16em] text-mint">Contact</h2>
          <p className="mt-4 text-sm text-muted">
            Official contact details will be published here once confirmed by Talento Academy.
          </p>
        </div>
      </Container>
      <Container className="border-t border-line py-5 text-sm text-muted">
        © {new Date().getFullYear()} Talento Academy. All rights reserved.
      </Container>
    </footer>
  );
}
