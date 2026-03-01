import { ReactNode } from 'react';
import { Link, useRouterState } from '@tanstack/react-router';
import { Car, LayoutDashboard, BookMarked, Settings, Zap } from 'lucide-react';

interface LayoutProps {
  children: ReactNode;
}

const navLinks = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/my-reservations', label: 'My Reservations', icon: BookMarked },
  { to: '/admin', label: 'AI Camera', icon: Settings },
];

export default function Layout({ children }: LayoutProps) {
  const routerState = useRouterState();
  const currentPath = routerState.location.pathname;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur-md">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-3 group">
            <div className="relative w-9 h-9 rounded-lg bg-neon/10 border border-neon/30 flex items-center justify-center group-hover:bg-neon/20 transition-colors">
              <img
                src="/assets/generated/car-icon.dim_128x128.png"
                alt="ParkAI Logo"
                className="w-6 h-6 object-contain"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                  e.currentTarget.nextElementSibling?.classList.remove('hidden');
                }}
              />
              <Car className="hidden w-5 h-5 text-neon" />
            </div>
            <div className="flex flex-col leading-none">
              <span className="font-display font-bold text-base text-foreground tracking-tight">
                Park<span className="text-neon">AI</span>
              </span>
              <span className="text-[10px] text-muted-foreground font-medium tracking-widest uppercase">
                Smart Parking
              </span>
            </div>
          </Link>

          {/* Navigation */}
          <nav className="hidden md:flex items-center gap-1">
            {navLinks.map(({ to, label, icon: Icon }) => {
              const isActive = to === '/' ? currentPath === '/' : currentPath.startsWith(to);
              return (
                <Link
                  key={to}
                  to={to}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                    isActive
                      ? 'bg-neon/10 text-neon border border-neon/20'
                      : 'text-muted-foreground hover:text-foreground hover:bg-secondary'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {label}
                </Link>
              );
            })}
          </nav>

          {/* Status indicator */}
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-neon animate-pulse" />
              <span className="hidden sm:inline font-medium">Live</span>
            </div>
            <div className="hidden sm:flex items-center gap-1 text-neon/70">
              <Zap className="w-3 h-3" />
              <span>AI Active</span>
            </div>
          </div>
        </div>

        {/* Mobile nav */}
        <div className="md:hidden border-t border-border">
          <div className="flex">
            {navLinks.map(({ to, label, icon: Icon }) => {
              const isActive = to === '/' ? currentPath === '/' : currentPath.startsWith(to);
              return (
                <Link
                  key={to}
                  to={to}
                  className={`flex-1 flex flex-col items-center gap-1 py-2 text-[10px] font-medium transition-colors ${
                    isActive ? 'text-neon' : 'text-muted-foreground'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {label}
                </Link>
              );
            })}
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="flex-1">
        {children}
      </main>

      {/* Footer */}
      <footer className="border-t border-border bg-card/50 py-6 mt-auto">
        <div className="container mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            <Car className="w-4 h-4 text-neon/60" />
            <span className="font-display font-medium">
              Park<span className="text-neon">AI</span>
            </span>
            <span>© {new Date().getFullYear()} Smart Parking Management</span>
          </div>
          <div className="flex items-center gap-1">
            <span>Built with</span>
            <span className="text-neon">♥</span>
            <span>using</span>
            <a
              href={`https://caffeine.ai/?utm_source=Caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(window.location.hostname || 'parkai-smart-parking')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-neon hover:text-neon/80 font-medium transition-colors"
            >
              caffeine.ai
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
