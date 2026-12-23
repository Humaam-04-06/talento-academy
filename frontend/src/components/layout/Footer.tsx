import { Link } from 'react-router-dom';
import { Container } from '@/components/ui/Container';
import { Logo } from '@/components/ui/Logo';
import TechText from '@/components/ui/TechText';
import { aiLinks, primaryLinks } from '@/data/navigation';

export function Footer() {
  return (
    <footer className="border-t border-line bg-charcoal">
      <Container className="grid gap-10 py-16 md:grid-cols-2 xl:grid-cols-4">
        <div>
          <Logo />
          <p className="mt-4 max-w-sm text-sm text-muted">
            Talento Academy is a technology learning center where students discover practical
            skills and prepare for real-world opportunities.
          </p>
        </div>
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-[0.16em] text-mint">Navigate</h2>
          <div className="mt-4 grid gap-2 text-sm text-muted">
            {primaryLinks.map((link) => (
              <Link key={link.to} to={link.to} className="hover:text-warm">
                {link.label}
              </Link>
            ))}
            <Link to="/login" className="hover:text-warm">
              Login
            </Link>
            <Link to="/register" className="hover:text-warm">
              Register
            </Link>
          </div>
        </div>
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-[0.16em] text-mint">Learning</h2>
          <div className="mt-4 grid gap-2 text-sm text-muted">
            <Link to="/courses" className="hover:text-warm">
              Courses
            </Link>
            <Link to="/workshops" className="hover:text-warm">
              Workshops
            </Link>
            <Link to="/mentors" className="hover:text-warm">
              Mentors
            </Link>
            <Link to="/contact" className="hover:text-warm">
              Contact
            </Link>
          </div>
        </div>
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-[0.16em] text-mint">AI Learning</h2>
          <div className="mt-4 grid gap-2 text-sm text-muted">
            {aiLinks.map((link) => (
              <Link key={link.to} to={link.to} className="hover:text-warm">
                {link.label}
              </Link>
            ))}
          </div>
          <p className="mt-6 text-sm text-muted">
            Official contact details and social links will appear here once confirmed by Talento
            Academy.
          </p>
        </div>
      </Container>
      <div className="border-t border-line/60">
        <Container className="py-4 sm:py-6">
          <div className="relative h-[120px] w-full sm:h-[170px] md:h-[220px] lg:h-[250px]">
            <TechText
              text="Academy"
              fontFamily="'Space Grotesk', 'Segoe UI', sans-serif"
              fontWeight={700}
              fontSize={190}
              letterSpacing={-0.04}
              color="#f5f5f0"
              accentColor="#c8ff00"
              reveal="letter"
              dashLength={4}
              dashGap={2}
              strokeWidth={1.5}
              specks={15}
              intro="none"
              introDuration={2}
              clickKick
              draggable
              guides={false}
              sweep
            />
          </div>
        </Container>
      </div>
      <Container className="border-t border-line py-5 text-sm text-muted">
        © {new Date().getFullYear()} Talento Academy. All rights reserved.
      </Container>
    </footer>
  );
}
