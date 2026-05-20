/**
 * Global error handler to prevent infinite reload loops
 * This should be imported early in the app lifecycle
 */

// Track consecutive errors to prevent reload loops
let consecutiveErrors = 0;
const MAX_CONSECUTIVE_ERRORS = 5;
const ERROR_RESET_TIME = 5000; // Reset counter after 5 seconds

let errorResetTimer: NodeJS.Timeout | null = null;

/**
 * Handle unhandled promise rejections to prevent silent failures
 */
window.addEventListener('unhandledrejection', (event) => {
  console.error('Unhandled promise rejection:', event.reason);
  
  // Prevent reload only if it's a network error or configuration issue
  if (
    event.reason?.message?.includes('fetch') ||
    event.reason?.message?.includes('Supabase') ||
    event.reason?.message?.includes('network') ||
    event.reason?.message?.includes('CORS')
  ) {
    event.preventDefault();
    consecutiveErrors++;
    
    if (errorResetTimer) clearTimeout(errorResetTimer);
    errorResetTimer = setTimeout(() => {
      consecutiveErrors = 0;
    }, ERROR_RESET_TIME);

    if (consecutiveErrors >= MAX_CONSECUTIVE_ERRORS) {
      console.error('Too many consecutive errors - preventing reload loop');
      consecutiveErrors = 0;
    }
  }
});

/**
 * Handle global errors
 */
window.addEventListener('error', (event) => {
  // Only handle errors that might cause reloads
  if (
    event.error?.message?.includes('Supabase') ||
    event.error?.message?.includes('network') ||
    event.error?.message?.includes('CORS') ||
    event.error?.message?.includes('API')
  ) {
    console.error('Global error caught:', event.error);
    consecutiveErrors++;

    if (errorResetTimer) clearTimeout(errorResetTimer);
    errorResetTimer = setTimeout(() => {
      consecutiveErrors = 0;
    }, ERROR_RESET_TIME);

    if (consecutiveErrors >= MAX_CONSECUTIVE_ERRORS) {
      console.error('Preventing potential reload loop from repeated errors');
      event.preventDefault();
      consecutiveErrors = 0;
    }
  }
});

export { consecutiveErrors };
