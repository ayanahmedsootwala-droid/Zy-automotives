/**
 * LazyImage — progressive image with blur-up skeleton effect.
 * Shows a skeleton shimmer while loading, then cross-fades the real image in.
 * Fully accessible: passes alt, className, and all img props through.
 */
import React, { useState, useCallback, memo } from 'react';
import { cn } from '@/lib/utils';

interface LazyImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  src: string;
  alt: string;
  /** Wrapper className (applies to the container div) */
  wrapperClassName?: string;
  /** Aspect ratio class applied to wrapper, e.g. "aspect-[4/3]". Default: none */
  aspectClassName?: string;
}

function LazyImage({
  src,
  alt,
  className,
  wrapperClassName,
  aspectClassName,
  ...props
}: LazyImageProps) {
  const [loaded, setLoaded] = useState(false);
  const [errored, setErrored] = useState(false);

  const handleLoad = useCallback(() => setLoaded(true), []);
  const handleError = useCallback(() => { setLoaded(true); setErrored(true); }, []);

  return (
    <div className={cn('relative overflow-hidden', aspectClassName, wrapperClassName)}>
      {/* Skeleton shimmer — visible until image loads */}
      {!loaded && (
        <div className="absolute inset-0 bg-muted animate-pulse" aria-hidden="true">
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-background/20 to-transparent -translate-x-full animate-[shimmer_1.5s_infinite]" />
        </div>
      )}

      {/* Fallback for broken images */}
      {errored && loaded && (
        <div className="absolute inset-0 bg-muted flex items-center justify-center">
          <svg className="w-8 h-8 text-muted-foreground/40" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
              d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
        </div>
      )}

      {/* Actual image — fades in once loaded */}
      <img
        src={src}
        alt={alt}
        loading="lazy"
        decoding="async"
        onLoad={handleLoad}
        onError={handleError}
        className={cn(
          'transition-opacity duration-500',
          loaded ? 'opacity-100' : 'opacity-0',
          className
        )}
        {...props}
      />
    </div>
  );
}

export default memo(LazyImage);
