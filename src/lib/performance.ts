/**
 * Performance monitoring and optimization utilities
 * Helps identify and log performance bottlenecks
 */

interface PerformanceMetric {
  name: string;
  duration: number;
  timestamp: number;
}

const metrics: PerformanceMetric[] = [];

/**
 * Measure execution time of a function or async operation
 */
export function measurePerformance<T extends (...args: unknown[]) => unknown>(
  name: string,
  fn: T
): T {
  return ((...args: unknown[]) => {
    const start = performance.now();
    const result = fn(...args);
    
    if (result instanceof Promise) {
      return result.finally(() => {
        const duration = performance.now() - start;
        recordMetric(name, duration);
      });
    }
    
    const duration = performance.now() - start;
    recordMetric(name, duration);
    return result;
  }) as T;
}

function recordMetric(name: string, duration: number) {
  const metric: PerformanceMetric = {
    name,
    duration,
    timestamp: Date.now(),
  };
  metrics.push(metric);
  
  // Log slow operations (> 100ms)
  if (duration > 100) {
    console.warn(`⚠️ Slow operation: ${name} took ${duration.toFixed(2)}ms`);
  }
}

/**
 * Get all recorded metrics
 */
export function getMetrics(): PerformanceMetric[] {
  return [...metrics];
}

/**
 * Clear metrics
 */
export function clearMetrics() {
  metrics.length = 0;
}

/**
 * Log performance summary
 */
export function logPerformanceSummary() {
  if (metrics.length === 0) {
    console.log('No performance metrics recorded');
    return;
  }

  const grouped = metrics.reduce(
    (acc, m) => {
      if (!acc[m.name]) acc[m.name] = [];
      acc[m.name].push(m.duration);
      return acc;
    },
    {} as Record<string, number[]>
  );

  console.group('📊 Performance Summary');
  Object.entries(grouped).forEach(([name, durations]) => {
    const avg = durations.reduce((a, b) => a + b, 0) / durations.length;
    const max = Math.max(...durations);
    const min = Math.min(...durations);
    console.log(
      `${name}: avg=${avg.toFixed(2)}ms, min=${min.toFixed(2)}ms, max=${max.toFixed(2)}ms, calls=${durations.length}`
    );
  });
  console.groupEnd();
}

/**
 * Report Web Vitals if available
 */
export function reportWebVitals() {
  if ('web-vital' in window) {
    const vitals = (window as any)['web-vital'];
    console.group('📈 Web Vitals');
    console.log('FCP:', vitals.fcp);
    console.log('LCP:', vitals.lcp);
    console.log('CLS:', vitals.cls);
    console.log('FID:', vitals.fid);
    console.groupEnd();
  }
}

// Auto-report on page unload (development only)
if (process.env.NODE_ENV === 'development') {
  window.addEventListener('beforeunload', () => {
    logPerformanceSummary();
  });
}
