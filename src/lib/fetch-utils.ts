/**
 * Network error handling utility to prevent infinite reloads on network failures
 */

interface FetchOptions extends RequestInit {
  retries?: number;
  timeout?: number;
  retryDelay?: number;
}

const DEFAULT_RETRIES = 3;
const DEFAULT_TIMEOUT = 10000;
const DEFAULT_RETRY_DELAY = 1000;

/**
 * Fetch wrapper with retry logic, timeout, and error handling
 * @param url - The URL to fetch
 * @param options - Fetch options with optional retry parameters
 * @returns Promise resolving to Response or null on failure
 */
export async function fetchWithRetry(
  url: string,
  options: FetchOptions = {}
): Promise<Response | null> {
  const {
    retries = DEFAULT_RETRIES,
    timeout = DEFAULT_TIMEOUT,
    retryDelay = DEFAULT_RETRY_DELAY,
    ...fetchOptions
  } = options;

  let lastError: Error | null = null;

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), timeout);

      const response = await fetch(url, {
        ...fetchOptions,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok && response.status >= 500) {
        // Retry on server errors
        if (attempt < retries) {
          await new Promise(resolve => setTimeout(resolve, retryDelay * Math.pow(2, attempt)));
          continue;
        }
      }

      return response;
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));

      // Don't retry on client errors
      if (error instanceof TypeError && error.message.includes('Failed to fetch')) {
        // Network error - retry with exponential backoff
        if (attempt < retries) {
          await new Promise(resolve => setTimeout(resolve, retryDelay * Math.pow(2, attempt)));
          continue;
        }
      }

      // AbortError means timeout
      if (lastError.name === 'AbortError') {
        if (attempt < retries) {
          await new Promise(resolve => setTimeout(resolve, retryDelay * Math.pow(2, attempt)));
          continue;
        }
      }
    }
  }

  if (lastError) {
    console.error(`Failed to fetch ${url} after ${retries + 1} attempts:`, lastError);
  }

  return null;
}

/**
 * Safe fetch that logs errors without crashing
 */
export async function safeFetch(
  url: string,
  options: FetchOptions = {}
): Promise<Response | null> {
  try {
    return await fetchWithRetry(url, options);
  } catch (error) {
    console.error('Unexpected error in safeFetch:', error);
    return null;
  }
}
