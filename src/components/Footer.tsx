import type { RouteKey } from '../../shared/types.ts';
import { useAuth } from '../contexts/AuthContext.tsx';

interface FooterProps {
  onNavigate: (route: RouteKey) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  const { user, isAdmin } = useAuth();

  return (
    <footer className="no-print bg-[#101010] border-t border-[#F2EBDD]/10 text-[#B8B0A3]">
      <div className="mx-auto max-w-[1360px] px-6 lg:px-10 py-16 lg:py-20">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-12 pb-14 border-b border-[#F2EBDD]/8">
          <div className="md:col-span-5">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="font-display text-3xl font-medium tracking-[0.22em] text-[#F2EBDD] cursor-pointer"
            >
              OBSIDIAN
            </button>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-[#B8B0A3]">
              A structured cybersecurity education institution built for disciplined practitioners—from foundational architecture to incident leadership.
            </p>
            <p className="mt-6 text-xs text-[#80664A]">
              All practical exercises operate exclusively inside owned, isolated, or explicitly authorized environments.
            </p>
          </div>

          <div className="md:col-span-2">
            <h3 className="text-xs font-semibold tracking-wider text-[#F2EBDD] mb-4">Curriculum</h3>
            <ul className="space-y-2.5 text-sm">
              {[
                { route: 'paths' as RouteKey, label: 'Learning Paths' },
                { route: 'courses' as RouteKey, label: 'Courses' },
                { route: 'labs' as RouteKey, label: 'Practice Labs' },
                { route: 'challenges' as RouteKey, label: 'Challenges' },
                { route: 'exams' as RouteKey, label: 'Examinations' },
              ].map((link) => (
                <li key={link.route}>
                  <button
                    type="button"
                    onClick={() => onNavigate(link.route)}
                    className="hover:text-[#C7A875] transition-colors cursor-pointer"
                  >
                    {link.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-2">
            <h3 className="text-xs font-semibold tracking-wider text-[#F2EBDD] mb-4">Institution</h3>
            <ul className="space-y-2.5 text-sm">
              {[
                { route: 'about' as RouteKey, label: 'About' },
                { route: 'youtube' as RouteKey, label: 'YouTube Hub' },
                { route: 'certifications' as RouteKey, label: 'Certifications' },
                { route: 'careers' as RouteKey, label: 'Career Pathways' },
                { route: 'resources' as RouteKey, label: 'Resources' },
                { route: 'contact' as RouteKey, label: 'Contact' },
              ].map((link) => (
                <li key={link.route}>
                  <button
                    type="button"
                    onClick={() => onNavigate(link.route)}
                    className="hover:text-[#C7A875] transition-colors cursor-pointer"
                  >
                    {link.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-3">
            <h3 className="text-xs font-semibold tracking-wider text-[#F2EBDD] mb-4">Portals</h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate(user ? 'dashboard' : 'auth')}
                  className="hover:text-[#C7A875] transition-colors cursor-pointer"
                >
                  {user ? 'Student Dashboard' : 'Sign In / Join'}
                </button>
              </li>
              {isAdmin ? (
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('admin')}
                    className="text-[#C7A875] hover:text-[#F2EBDD] transition-colors cursor-pointer"
                  >
                    Administration Centre
                  </button>
                </li>
              ) : null}
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('certifications')}
                  className="hover:text-[#C7A875] transition-colors cursor-pointer"
                >
                  Verify a Certificate
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#B8B0A3]/75">
          <span>&copy; {new Date().getFullYear()} OBSIDIAN Digital Intelligence Institute</span>
          <span>Understand the threat. Master the technology. Protect the future.</span>
        </div>
      </div>
    </footer>
  );
}
