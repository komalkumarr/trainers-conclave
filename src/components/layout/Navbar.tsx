import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X, LogIn, UserPlus, LayoutDashboard } from 'lucide-react';
import Button from '../ui/Button';
import { useAuth } from '../../contexts/AuthContext';

const publicLinks = [
  { label: 'Assignments', href: '/assignments' },
  { label: 'Trainers', href: '/trainers' },
  { label: 'Events', href: '/events' },
  { label: 'Marketplace', href: '/marketplace' },
  { label: 'About', href: '/about' },
];

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const { user, loading } = useAuth();

  const isLanding = location.pathname === '/';

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-40 transition-all duration-300
        ${isLanding ? 'bg-transparent' : 'bg-white/95 backdrop-blur-md border-b border-neutral-200'}`}
    >
      <div className="container-app">
        <div className="flex items-center justify-between h-16 md:h-18">
          <Link to="/" className="flex items-center group">
            <img
              src="/234264543.png"
              alt="Trainers Conclave"
              className={`h-10 w-auto object-contain transition-opacity group-hover:opacity-90
                ${isLanding ? 'brightness-0 invert' : ''}`}
            />
          </Link>

          <nav className="hidden md:flex items-center gap-1">
            {publicLinks.map((link) => (
              <Link
                key={link.href}
                to={link.href}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors
                  ${location.pathname === link.href
                    ? (isLanding ? 'bg-white/20 text-white' : 'bg-primary-50 text-primary-700')
                    : (isLanding ? 'text-white/80 hover:text-white hover:bg-white/10' : 'text-neutral-600 hover:text-neutral-800 hover:bg-neutral-100')
                  }`}
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="hidden md:flex items-center gap-3">
            {!loading && user ? (
              <Link to="/dashboard">
                <Button variant={isLanding ? 'secondary' : 'primary'} size="sm" icon={<LayoutDashboard className="w-4 h-4" />}>
                  Dashboard
                </Button>
              </Link>
            ) : (
              <>
                <Link to="/login">
                  <Button variant={isLanding ? 'ghost' : 'outline'} size="sm" icon={<LogIn className="w-4 h-4" />} className={isLanding ? 'text-white hover:text-neutral-800' : ''}>
                    Sign In
                  </Button>
                </Link>
                <Link to="/register">
                  <Button variant="secondary" size="sm" icon={<UserPlus className="w-4 h-4" />}>
                    Get Started
                  </Button>
                </Link>
              </>
            )}
          </div>

          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className={`md:hidden p-2 rounded-lg transition-colors
              ${isLanding ? 'text-white hover:bg-white/10' : 'text-neutral-600 hover:bg-neutral-100'}`}
          >
            {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden bg-white border-b border-neutral-200 animate-slide-down">
          <div className="container-app py-4 space-y-1">
            {publicLinks.map((link) => (
              <Link
                key={link.href}
                to={link.href}
                onClick={() => setMobileOpen(false)}
                className={`block px-4 py-3 rounded-xl text-sm font-medium transition-colors
                  ${location.pathname === link.href
                    ? 'bg-primary-50 text-primary-700'
                    : 'text-neutral-600 hover:bg-neutral-50'
                  }`}
              >
                {link.label}
              </Link>
            ))}
            <div className="pt-3 flex flex-col gap-2 border-t border-neutral-100 mt-3">
              {!loading && user ? (
                <Link to="/dashboard" onClick={() => setMobileOpen(false)}>
                  <Button variant="primary" size="md" className="w-full" icon={<LayoutDashboard className="w-4 h-4" />}>
                    Dashboard
                  </Button>
                </Link>
              ) : (
                <>
                  <Link to="/login" onClick={() => setMobileOpen(false)}>
                    <Button variant="outline" size="md" className="w-full" icon={<LogIn className="w-4 h-4" />}>
                      Sign In
                    </Button>
                  </Link>
                  <Link to="/register" onClick={() => setMobileOpen(false)}>
                    <Button variant="secondary" size="md" className="w-full" icon={<UserPlus className="w-4 h-4" />}>
                      Get Started
                    </Button>
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
