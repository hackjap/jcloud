// Configuration for API base URL resolution
// Priority:
// 1) VITE_API_BASE_URL (absolute or relative)
// 2) '/api/v1' (same-origin path; recommended for production behind ingress)

function stripTrailingSlash(value) {
  return value.endsWith('/') ? value.slice(0, -1) : value;
}

function coerceHttpsIfNeeded(value) {
  try {
    // Only adjust when running on HTTPS and provided value is absolute HTTP URL
    if (
      typeof window !== 'undefined' &&
      window.location.protocol === 'https:' &&
      value.startsWith('http://')
    ) {
      const url = new URL(value);
      url.protocol = 'https:';
      return stripTrailingSlash(url.toString());
    }
  } catch {
    // If parsing fails, return the original value
  }
  return stripTrailingSlash(value);
}

const resolvedApiBase = (() => {
  const fromEnv = import.meta.env?.VITE_API_BASE_URL;
  if (fromEnv && fromEnv.trim().length > 0) {
    return coerceHttpsIfNeeded(fromEnv.trim());
  }
  return '/api/v1';
})();

export const config = {
  // Prefer same-origin path to avoid mixed content and CORS in production
  apiBaseUrl: resolvedApiBase,
};
