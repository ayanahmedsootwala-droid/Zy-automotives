/**
 * Responsive utility constants and helpers
 * Helps maintain consistent responsive behavior across the app
 */

import React from 'react';

export const MOBILE_BREAKPOINT = 640; // sm
export const TABLET_BREAKPOINT = 768; // md
export const DESKTOP_BREAKPOINT = 1024; // lg
export const LARGE_DESKTOP_BREAKPOINT = 1280; // xl

/**
 * Common responsive class patterns
 */
export const responsiveClasses = {
  container: 'w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8',
  grid: {
    auto: 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6',
    twoCol: 'grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6',
    threeCol: 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6',
    fourCol: 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6',
  },
  flex: {
    centerCol: 'flex flex-col items-center justify-center',
    spaceBetween: 'flex flex-col gap-4 md:flex-row md:justify-between md:items-center',
  },
  padding: {
    section: 'py-8 sm:py-12 md:py-16 lg:py-20',
    container: 'p-4 sm:p-6 md:p-8',
  },
  margin: {
    bottom: 'mb-4 sm:mb-6 md:mb-8',
    top: 'mt-4 sm:mt-6 md:mt-8',
  },
  text: {
    responsive: 'text-sm sm:text-base md:text-lg lg:text-xl',
    heading1: 'text-2xl sm:text-3xl md:text-4xl lg:text-5xl',
    heading2: 'text-xl sm:text-2xl md:text-3xl lg:text-4xl',
    heading3: 'text-lg sm:text-xl md:text-2xl lg:text-3xl',
  },
};

/**
 * Hook to check current viewport
 */
export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = React.useState(false);

  React.useEffect(() => {
    const media = window.matchMedia(query);
    if (media.matches !== matches) {
      setMatches(media.matches);
    }

    const listener = () => setMatches(media.matches);
    media.addEventListener('change', listener);
    return () => media.removeEventListener('change', listener);
  }, [matches, query]);

  return matches;
}

/**
 * Common viewport checks
 */
export function useIsMobile(): boolean {
  return useMediaQuery(`(max-width: ${TABLET_BREAKPOINT - 1}px)`);
}

export function useIsTablet(): boolean {
  return useMediaQuery(`(min-width: ${TABLET_BREAKPOINT}px) and (max-width: ${DESKTOP_BREAKPOINT - 1}px)`);
}

export function useIsDesktop(): boolean {
  return useMediaQuery(`(min-width: ${DESKTOP_BREAKPOINT}px)`);
}
