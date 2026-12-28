import { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
import type { RouteKey } from '../../shared/types.ts';
import { useAuth } from '../contexts/AuthContext.tsx';

interface NavbarProps {
  currentRoute: RouteKey;
  onNavigate: (route: RouteKey) => void;
}

const NAV_ITEMS: { route: RouteKey; label: string }[] = [
  { route: 'paths', label: 'Paths' },
  { route: 'courses', label: 'Courses' },
  { route: 'labs', label: 'Labs' },
  { route: 'exams', label: 'Exams' },
  { route: 'youtube', label: 'YouTube' },
  { route: 'about', label: 'About' },
];

export function Navbar({ currentRoute, onNavigate }: NavbarProps) {
  const { user } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 32);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleLink = (route: RouteKey) => {
    setMobileOpen(false);
    onNavigate(route);
  };

  return (
    <header
      className={`no-print fixed top-0 left-0 right-0 z-50 transition-colors duration-300 ${
        scrolled || mobileOpen
          ? 'bg-[#101010]/94 backdrop-blur-md border-b border-[#F2EBDD]/10'
          : 'bg-gradient-to-b from-[#101010]/80 to-transparent border-b border-transparent'
      }`}
    >
      <div className="mx-auto max-w-[1360px] h-16 px-6 lg:px-10 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleLink('home')}
          className="font-display text-2xl font-medium tracking-[0.22em] text-[#F2EBDD] hover:text-[#C7A875] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          aria-label="OBSIDIAN Home"
        >
          OBSIDIAN
        </button>

        {/* Zone 2: 5 concise single-line text navigation links */}
        <nav className="hidden md:flex items-center gap-8" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const active =
              currentRoute === item.route ||
              (item.route === 'courses' && (currentRoute === 'course-detail' || currentRoute === 'lesson')) ||
              (item.route === 'exams' && currentRoute === 'exam-session');
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => handleLink(item.route)}
                className={`relative text-[13px] font-medium tracking-wide transition-colors whitespace-nowrap shrink-0 py-1 cursor-pointer ${
                  active ? 'text-[#C7A875]' : 'text-[#B8B0A3] hover:text-[#F2EBDD]'
                }`}
              >
                {item.label}
                {active ? (
                  <span className="absolute left-0 right-0 -bottom-0.5 h-[1px] bg-[#C7A875]" />
                ) : null}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => handleLink(user ? 'dashboard' : 'auth')}
            className="hidden md:inline-flex items-center justify-center btn-champagne px-5 py-2 text-xs font-semibold tracking-wide whitespace-nowrap shrink-0 cursor-pointer"
          >
            {user ? 'Dashboard' : 'Enter Platform'}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center h-10 w-10 text-[#F2EBDD] hover:text-[#C7A875] cursor-pointer"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Responsive Mobile Drawer */}
      {mobileOpen ? (
        <nav
          className="md:hidden bg-[#101010] border-b border-[#F2EBDD]/10 px-6 pb-6 pt-2 flex flex-col gap-1"
          aria-label="Mobile navigation"
        >
          {[
            ...NAV_ITEMS,
            { route: 'challenges' as RouteKey, label: 'Challenges' },
            { route: 'certifications' as RouteKey, label: 'Certifications' },
            { route: 'careers' as RouteKey, label: 'Careers' },
            { route: 'resources' as RouteKey, label: 'Resources' },
            { route: 'contact' as RouteKey, label: 'Contact' },
          ].map((item) => (
            <button
              key={item.route}
              type="button"
              onClick={() => handleLink(item.route)}
              className={`text-left py-3 text-sm border-b border-[#F2EBDD]/6 transition-colors cursor-pointer ${
                currentRoute === item.route ? 'text-[#C7A875]' : 'text-[#F2EBDD]/85 hover:text-[#C7A875]'
              }`}
            >
              {item.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => handleLink(user ? 'dashboard' : 'auth')}
            className="btn-champagne mt-4 py-3 text-sm font-semibold text-center cursor-pointer"
          >
            {user ? 'Open Dashboard' : 'Enter Platform'}
          </button>
        </nav>
      ) : null}
    </header>
  );
}
