import { ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { Header } from './Header';
import { FloatingNav } from './navigation/FloatingNav';
import { useNavigation } from '../hooks/useNavigation';
import { useLocation } from 'react-router-dom';

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const { getCurrentCategoryConfig } = useNavigation();
  const current = getCurrentCategoryConfig();
  const showNav = useMemo(() => !!current && current.items.length >= 1, [current]);
  const railWidthPx = 96; // reserved padding when overlap occurs
  const navLeftPx = 32;   // visual left offset for the floating nav itself
  const navApproxWidthPx = 56; // approximate container width including borders

  const location = useLocation();
  const contentRef = useRef<HTMLDivElement>(null);
  const [reserveRail, setReserveRail] = useState(false);

  // Determine if content would overlap the floating nav; if so, reserve rail
  useEffect(() => {
    if (!showNav) {
      setReserveRail(false);
      return;
    }

    const compute = () => {
      try {
        const root = contentRef.current;
        if (!root) return;
        const container = root.querySelector('.container') as HTMLElement | null;
        const left = (container ?? root).getBoundingClientRect().left;
        const navRight = navLeftPx + navApproxWidthPx + 8; // add safe gap
        setReserveRail(left < navRight);
      } catch (_) {
        // fallback conservative: don't reserve
        setReserveRail(false);
      }
    };

    compute();
    const onResize = () => compute();
    window.addEventListener('resize', onResize);
    // Also re-evaluate after a tick to catch late layout
    const timer = setTimeout(compute, 50);
    return () => {
      window.removeEventListener('resize', onResize);
      clearTimeout(timer);
    };
  }, [showNav, location.pathname]);

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />

      {/* Floating nav + reserved vertical rail */}
      <div style={{ ['--floating-rail-width' as any]: `${reserveRail ? railWidthPx : 0}px`, ['--floating-nav-left' as any]: `${navLeftPx}px` }}>
        <FloatingNav />
      </div>
      {/* Reserve a vertical gutter so content never overlaps the floating nav */}
      {showNav && reserveRail && (
        <div
          aria-hidden
          className="fixed left-0 top-0 bottom-0 w-24 pointer-events-none z-40"
        />
      )}

      {/* Content wrapper with adaptive left padding matching rail width */}
      <div
        ref={contentRef}
        className="pl-[var(--floating-rail-width)] transition-[padding] duration-300"
        style={{ ['--floating-rail-width' as any]: `${reserveRail ? railWidthPx : 0}px` }}
      >
        {children}
      </div>
    </div>
  );
}
