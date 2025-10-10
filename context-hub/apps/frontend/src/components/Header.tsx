import { useState, useRef, useEffect } from 'react';
import { Menu, X } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { WorkspaceBreadcrumb } from './WorkspaceBreadcrumb';
import okestroLogo from '@/assets/images/okestro_log1.png';
import { useWorkspaceState } from '../lib/workspaceContext';

// 상단바 전용 Link 컴포넌트
interface HeaderLinkProps {
  to: string;
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  'aria-label'?: string;
}

const HeaderLink: React.FC<HeaderLinkProps> = ({
  to,
  children,
  className = '',
  onClick,
  'aria-label': ariaLabel,
}) => {
  const linkRef = useRef<HTMLAnchorElement>(null);
  const location = useLocation();

  const isActive = location.pathname === to;
  const baseClasses =
    'px-3 py-2 rounded-lg transition-all duration-200 font-medium';
  const isLabLink = to === '/lab' || className.includes('text-blue-700');
  const activeClasses = isActive
    ? isLabLink
      ? ''
      : 'text-base font-bold'
    : isLabLink
      ? 'text-sm'
      : 'text-sm text-gray-600 hover:text-gray-900 hover:bg-gray-100/60';

  const linkStyle = {
    outline: 'none',
    boxShadow: 'none',
    border: 'none',
  } as React.CSSProperties;

  useEffect(() => {
    const linkElement = linkRef.current;
    if (linkElement) {
      linkElement.style.setProperty('outline', 'none', 'important');
      linkElement.style.setProperty('box-shadow', 'none', 'important');
      linkElement.style.setProperty('border', 'none', 'important');

      const handleFocus = () => {
        linkElement.style.setProperty('outline', 'none', 'important');
        linkElement.style.setProperty('box-shadow', 'none', 'important');
        linkElement.style.setProperty('border', 'none', 'important');
      };
      const handleMouseDown = () => {
        linkElement.style.setProperty('outline', 'none', 'important');
        linkElement.style.setProperty('box-shadow', 'none', 'important');
        linkElement.style.setProperty('border', 'none', 'important');
      };

      linkElement.addEventListener('focus', handleFocus);
      linkElement.addEventListener('focusin', handleFocus);
      linkElement.addEventListener('mousedown', handleMouseDown);
      linkElement.addEventListener('click', handleFocus);

      return () => {
        linkElement.removeEventListener('focus', handleFocus);
        linkElement.removeEventListener('focusin', handleFocus);
        linkElement.removeEventListener('mousedown', handleMouseDown);
        linkElement.removeEventListener('click', handleFocus);
      };
    }
  }, []);

  return (
    <Link
      ref={linkRef}
      to={to}
      className={`${baseClasses} ${activeClasses} ${className}`}
      style={linkStyle}
      onClick={onClick}
      aria-label={ariaLabel}
    >
      {children}
    </Link>
  );
};

export function Header() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const { selectedWorkspace } = useWorkspaceState();
  const hasWorkspace = !!selectedWorkspace;

  const handleNavigationClick = () => {
    setIsMobileMenuOpen(false);
  };

  return (
    <header className="bg-white/95 backdrop-blur-md sticky top-0 z-50 border-b border-gray-100">
      <div className="w-full px-4 sm:px-6 lg:px-8 h-16 flex items-center gap-4">
        {/* Logo + Workspace Breadcrumb */}
        <div className="flex items-center gap-3">
          <Link
            to="/"
            className="flex items-center gap-1 hover:opacity-80 transition-all duration-200"
          >
            <img
              src={okestroLogo}
              alt="Context Hub Logo"
              className="w-8 h-8 rounded-lg shadow-sm object-cover"
            />
            <span className="font-semibold text-gray-900 tracking-tight">
              Context Hub
            </span>
          </Link>
          {/* 워크스페이스 브레드크럼: 워크스페이스 미선택 시 비표시 */}
          {hasWorkspace && <WorkspaceBreadcrumb />}
        </div>

        {/* Desktop Navigation (오른쪽 정렬) */}
        <div className="hidden md:flex items-center gap-6 ml-auto">
          <nav className="flex items-center gap-1">
            <a
              href="/external-docs"
              target="_blank"
              rel="noopener noreferrer"
              onClick={handleNavigationClick}
              className="px-3 py-2 rounded-lg transition-all duration-200 font-medium text-sm text-gray-600 hover:text-gray-900 hover:bg-gray-100/60"
            >
              Docs
            </a>
            <HeaderLink to="/landing" onClick={handleNavigationClick}>
              About
            </HeaderLink>
            <HeaderLink to="/changelog" onClick={handleNavigationClick}>
              Changelog
            </HeaderLink>
            <HeaderLink
              to="/lab"
              className="ml-2 text-blue-700 hover:text-white hover:bg-blue-700/90 bg-blue-50 border border-blue-200 font-semibold"
              onClick={handleNavigationClick}
              aria-label="Lab (Beta)"
            >
              <span className="inline-flex items-center gap-2">
                LAB
                <Badge className="text-[10px] px-1.5 py-0 bg-blue-100 text-blue-800 border-blue-200">
                  BETA
                </Badge>
              </span>
            </HeaderLink>
          </nav>
        </div>

        {/* Mobile Menu Button */}
        <Button
          variant="ghost"
          size="sm"
          className="md:hidden hover:bg-gray-100/60 rounded-lg transition-all duration-200"
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
        >
          {isMobileMenuOpen ? (
            <X className="w-5 h-5" />
          ) : (
            <Menu className="w-5 h-5" />
          )}
        </Button>
      </div>

      {/* Mobile Menu */}
      {isMobileMenuOpen && (
        <div className="md:hidden border-t border-gray-100 bg-white/95 backdrop-blur-md">
          <div className="container mx-auto px-6 py-4">
            <nav className="flex flex-col gap-2">
              <a
                href="/external-docs"
                target="_blank"
                rel="noopener noreferrer"
                onClick={handleNavigationClick}
                className="px-3 py-2 rounded-lg transition-all duration-200 font-medium text-sm text-gray-600 hover:text-gray-900 hover:bg-gray-100/60"
              >
                Docs
              </a>
              <HeaderLink to="/landing" onClick={handleNavigationClick}>
                About
              </HeaderLink>
              <HeaderLink to="/changelog" onClick={handleNavigationClick}>
                Changelog
              </HeaderLink>
              <HeaderLink
                to="/lab"
                className="text-blue-700 hover:text-white hover:bg-blue-700/90 bg-blue-50 border border-blue-200 font-semibold"
                onClick={handleNavigationClick}
                aria-label="Lab (Beta)"
              >
                <span className="inline-flex items-center gap-2">
                  LAB
                  <Badge className="text-[10px] px-1.5 py-0 bg-blue-100 text-blue-800 border-blue-200">
                    BETA
                  </Badge>
                </span>
              </HeaderLink>
            </nav>
          </div>
        </div>
      )}
    </header>
  );
}
