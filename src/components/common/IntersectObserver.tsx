import React, { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';

const IntersectObserver = () => {
  const location = useLocation();
  // Hold the Observer ref lazily so we don't crash if the package doesn't resolve
  const observerRef = useRef<{ restart: () => void; start: () => void } | null>(null);

  useEffect(() => {
    // Lazy-load tailwindcss-intersect and gracefully skip if unavailable
    import('tailwindcss-intersect')
      .then((mod) => {
        observerRef.current = mod.Observer ?? null;
        observerRef.current?.start?.();
      })
      .catch(() => {
        // Package not available — intersection animations simply won't run
      });
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        observerRef.current?.restart?.();
      } catch {
        // Ignore restart errors silently
      }
    }, 100);
    return () => clearTimeout(timer);
  }, [location]);

  return null;
};

export default IntersectObserver;
