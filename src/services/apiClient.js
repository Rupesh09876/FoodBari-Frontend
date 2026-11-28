/**
 * FoodBari Centralized API Client
 * Enterprise Fetch wrapper with in-memory JWT storage, automatic 401 token refresh,
 * request queuing for concurrent 401s, and consistent error handling.
 */

const BASE_URL = (
  (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_API_BASE_URL) ||
  (typeof process !== 'undefined' && process.env?.VITE_API_BASE_URL) ||
  'http://localhost:5000/api/v1'
).replace(/\/+$/, '');

// In-memory access token storage (never written to localStorage)
let inMemoryAccessToken = null;

// Session hint in localStorage indicates an active authenticated session exists.
// Crucial: contains NO credentials or tokens. Merely signals whether /auth/refresh
// should be queried on initial application mount or whether user is a guest.
const SESSION_HINT_KEY = 'foodbari_has_session';

export function hasSessionHint() {
  try {
    return localStorage.getItem(SESSION_HINT_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setSessionHint(hasSession) {
  try {
    if (hasSession) {
      localStorage.setItem(SESSION_HINT_KEY, 'true');
    } else {
      localStorage.removeItem(SESSION_HINT_KEY);
    }
  } catch {}
}

// Controls whether silent token refresh attempts are permitted.
// Initialized directly from the session hint so guest visitors never trigger 401 storms.
let canAttemptRefresh = hasSessionHint();

// Subscribers for auth state changes
const authFailureSubscribers = new Set();
const tokenRefreshedSubscribers = new Set();

// Shared refresh promise to prevent duplicate concurrent refresh calls within this tab
let refreshPromise = null;

// Cross-Tab BroadcastChannel & Web Locks Synchronization
const AUTH_CHANNEL_NAME = 'foodbari_auth_channel';
const LAST_REFRESH_KEY = 'foodbari_last_refresh_timestamp';
const RECENT_REFRESH_THRESHOLD_MS = 4000; // 4 seconds

let authChannel = null;
let cachedUser = null;

if (typeof window !== 'undefined' && typeof BroadcastChannel !== 'undefined') {
  try {
    authChannel = new BroadcastChannel(AUTH_CHANNEL_NAME);
    authChannel.onmessage = (event) => {
      const msg = event?.data;
      if (!msg || typeof msg !== 'object') return;

      switch (msg.type) {
        case 'TOKEN_REFRESHED':
        case 'LOGIN_SUCCESS':
          if (msg.accessToken) {
            inMemoryAccessToken = msg.accessToken;
            canAttemptRefresh = true;
            cachedUser = msg.user || null;
            notifyTokenRefreshed(msg.accessToken, msg.user);
          }
          break;
        case 'LOGOUT':
          inMemoryAccessToken = null;
          canAttemptRefresh = false;
          cachedUser = null;
          notifyAuthFailure(new ApiError('Logged out from another tab', 401, 'LOGGED_OUT'));
          break;
        case 'AUTH_FAILURE':
          inMemoryAccessToken = null;
          canAttemptRefresh = false;
          cachedUser = null;
          notifyAuthFailure(new ApiError(msg.message || 'Session expired', 401, 'SESSION_EXPIRED'));
          break;
        default:
          break;
      }
    };
  } catch (e) {
    console.debug('[ApiClient] BroadcastChannel initialization skipped:', e);
  }
}

/**
 * Broadcasts authentication lifecycle events to all other open tabs/windows.
 * @param {object} event
 */
export function broadcastAuthEvent(event) {
  if (authChannel) {
    try {
      authChannel.postMessage(event);
    } catch {}
  }
  // Secondary fallback via storage event for environments where BroadcastChannel is constrained
  try {
    localStorage.setItem('foodbari_auth_event', JSON.stringify({ ...event, _t: Date.now() }));
  } catch {}
}

// Storage event listener fallback for cross-tab sync
if (typeof window !== 'undefined' && window.addEventListener) {
  window.addEventListener('storage', (e) => {
    if (e.key === 'foodbari_auth_event' && e.newValue) {
      try {
        const msg = JSON.parse(e.newValue);
        if (msg.type === 'TOKEN_REFRESHED' && msg.accessToken) {
          inMemoryAccessToken = msg.accessToken;
          canAttemptRefresh = true;
          cachedUser = msg.user || null;
          notifyTokenRefreshed(msg.accessToken, msg.user);
        } else if (msg.type === 'LOGOUT') {
          inMemoryAccessToken = null;
          canAttemptRefresh = false;
          cachedUser = null;
          notifyAuthFailure(new ApiError('Logged out from another tab', 401, 'LOGGED_OUT'));
        }
      } catch {}
    }
  });
}

export class ApiError extends Error {
  constructor(message, status, code, details) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

/**
 * Sets the active in-memory JWT access token.
 * @param {string | null} token
 */
export function setAccessToken(token) {
  inMemoryAccessToken = token;
  if (token) {
    canAttemptRefresh = true;
    setSessionHint(true);
  }
}

/**
 * Returns the current in-memory JWT access token.
 * @returns {string | null}
 */
export function getAccessToken() {
  return inMemoryAccessToken;
}

/**
 * Subscribe to authentication failure events (e.g. refresh token expired or revoked).
 * @param {Function} callback
 * @returns {Function} unsubscribe function
 */
export function onAuthFailure(callback) {
  authFailureSubscribers.add(callback);
  return () => authFailureSubscribers.delete(callback);
}

/**
 * Subscribe to token refresh events.
 * @param {Function} callback
 * @returns {Function} unsubscribe function
 */
export function onTokenRefreshed(callback) {
  tokenRefreshedSubscribers.add(callback);
  return () => tokenRefreshedSubscribers.delete(callback);
}

function notifyAuthFailure(error) {
  for (const subscriber of authFailureSubscribers) {
    try {
      subscriber(error);
    } catch (e) {
      console.error('[ApiClient] Error in auth failure subscriber:', e);
    }
  }
}

function notifyTokenRefreshed(newToken, user) {
  for (const subscriber of tokenRefreshedSubscribers) {
    try {
      subscriber(newToken, user);
    } catch (e) {
      console.error('[ApiClient] Error in token refreshed subscriber:', e);
    }
  }
}

/**
 * Executes a token refresh call against POST /auth/refresh with credentials: 'include'.
 * Protected by both an in-memory Promise mutex (for concurrent requests in the current tab)
 * and the Web Locks API (for concurrent requests across multiple browser tabs).
 */
export async function performTokenRefresh() {
  if (refreshPromise) {
    return refreshPromise;
  }

  refreshPromise = (async () => {
    // Inner worker that performs the actual network refresh call with freshness gating
    const doNetworkRefresh = async () => {
      // Cross-tab deduplication: Check if another tab just completed a refresh while we were awaiting the Web Lock
      const lastRefresh = Number(localStorage.getItem(LAST_REFRESH_KEY) || 0);
      const elapsed = Date.now() - lastRefresh;
      if (inMemoryAccessToken && elapsed < RECENT_REFRESH_THRESHOLD_MS) {
        // Another tab already rotated the token and broadcasted it
        return { accessToken: inMemoryAccessToken, user: cachedUser };
      }

      const res = await fetch(`${BASE_URL}/auth/refresh`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include', // Sends HTTP-only refreshToken cookie
      });

      if (!res.ok) {
        canAttemptRefresh = false;
        setSessionHint(false);
        setAccessToken(null);
        cachedUser = null;
        const errorData = await res.json().catch(() => ({}));
        const err = new ApiError(
          errorData.error?.message || 'Session expired. Please log in again.',
          res.status,
          errorData.error?.code || 'SESSION_EXPIRED',
          errorData.error?.details
        );
        notifyAuthFailure(err);
        broadcastAuthEvent({ type: 'AUTH_FAILURE', message: err.message, code: err.code });
        throw err;
      }

      const json = await res.json();
      const newAccessToken = json.data?.accessToken;
      const user = json.data?.user;

      if (!newAccessToken) {
        canAttemptRefresh = false;
        setSessionHint(false);
        setAccessToken(null);
        cachedUser = null;
        const err = new ApiError('No access token returned from refresh endpoint', 500, 'REFRESH_FAILED');
        notifyAuthFailure(err);
        broadcastAuthEvent({ type: 'AUTH_FAILURE', message: err.message, code: err.code });
        throw err;
      }

      // Record successful refresh timestamp
      try {
        localStorage.setItem(LAST_REFRESH_KEY, String(Date.now()));
      } catch {}

      cachedUser = user;
      canAttemptRefresh = true;
      setSessionHint(true);
      setAccessToken(newAccessToken);
      notifyTokenRefreshed(newAccessToken, user);

      // Broadcast fresh token to all other open tabs
      broadcastAuthEvent({
        type: 'TOKEN_REFRESHED',
        accessToken: newAccessToken,
        user,
      });

      return { accessToken: newAccessToken, user };
    };

    try {
      // 1. Cross-tab mutual exclusion via Web Locks API (Chrome 69+, Safari 15.4+, Firefox 96+, Edge 79+)
      if (typeof navigator !== 'undefined' && navigator.locks && navigator.locks.request) {
        return await navigator.locks.request('foodbari_auth_refresh_lock', async () => {
          return await doNetworkRefresh();
        });
      }

      // 2. Single-context execution fallback
      return await doNetworkRefresh();
    } catch (err) {
      canAttemptRefresh = false;
      setSessionHint(false);
      setAccessToken(null);
      notifyAuthFailure(err);
      throw err;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

/**
 * Core HTTP request handler.
 * @param {string} endpoint
 * @param {RequestInit & { _isRetry?: boolean, params?: Record<string, any> }} options
 * @returns {Promise<any>}
 */
async function request(endpoint, options = {}) {
  const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;

  // If a request is explicitly made to POST /auth/refresh, route it through
  // the singleton mutex performTokenRefresh() to guarantee deduplication
  if (cleanEndpoint === '/auth/refresh' && (options.method === 'POST' || !options.method)) {
    const refreshResult = await performTokenRefresh();
    return {
      success: true,
      data: refreshResult,
    };
  }

  let url = `${BASE_URL}${cleanEndpoint}`;

  // Append query params if provided
  if (options.params && typeof options.params === 'object') {
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries(options.params)) {
      if (value !== undefined && value !== null && value !== '') {
        query.append(key, String(value));
      }
    }
    const queryString = query.toString();
    if (queryString) {
      url += (url.includes('?') ? '&' : '?') + queryString;
    }
  }

  const headers = new Headers(options.headers || {});

  // Add Authorization header if access token exists
  if (inMemoryAccessToken && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${inMemoryAccessToken}`);
  }

  // Set Content-Type for JSON payloads if not already specified
  if (options.body && !(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const fetchOptions = {
    ...options,
    headers,
    credentials: 'include', // Always send HTTP-only cookies
  };

  // Convert object body to JSON string if needed
  if (fetchOptions.body && typeof fetchOptions.body === 'object' && !(fetchOptions.body instanceof FormData)) {
    fetchOptions.body = JSON.stringify(fetchOptions.body);
  }

  let res;
  try {
    res = await fetch(url, fetchOptions);
  } catch (networkErr) {
    throw new ApiError(
      'Unable to connect to the server. Please check your internet connection.',
      0,
      'NETWORK_ERROR',
      networkErr
    );
  }

  // Handle 401 Unauthorized for token refresh
  if (res.status === 401) {
    const isAuthEndpoint = [
      '/auth/login',
      '/auth/register',
      '/auth/refresh',
      '/auth/logout',
    ].some((p) => cleanEndpoint.startsWith(p));

    // Only attempt refresh if:
    // 1. Not an authentication endpoint itself
    // 2. Has not already retried
    // 3. canAttemptRefresh is true
    // 4. Session hint exists (user was previously authenticated)
    if (!isAuthEndpoint && !options._isRetry && canAttemptRefresh && hasSessionHint()) {
      try {
        await performTokenRefresh();
        // Retry the original request once with the new access token
        return await request(endpoint, {
          ...options,
          _isRetry: true,
        });
      } catch (refreshErr) {
        // If refresh failed, reject with the refresh failure
        throw refreshErr;
      }
    }
  }

  // Handle successful response
  if (res.ok) {
    if (res.status === 204) {
      return options.includeHeaders ? { data: null, headers: res.headers, status: res.status } : null;
    }
    const contentType = res.headers.get('content-type');
    const data = (contentType && contentType.includes('application/json'))
      ? await res.json()
      : await res.text();
    if (options.includeHeaders) {
      return { data, headers: res.headers, status: res.status };
    }
    return data;
  }

  // Handle error responses from backend envelope
  const errorData = await res.json().catch(() => ({}));
  throw new ApiError(
    errorData.error?.message || `Request failed with status ${res.status}`,
    res.status,
    errorData.error?.code || 'REQUEST_FAILED',
    errorData.error?.details
  );
}

export const apiClient = {
  get: (endpoint, options) => request(endpoint, { ...options, method: 'GET' }),
  post: (endpoint, body, options) => request(endpoint, { ...options, method: 'POST', body }),
  patch: (endpoint, body, options) => request(endpoint, { ...options, method: 'PATCH', body }),
  put: (endpoint, body, options) => request(endpoint, { ...options, method: 'PUT', body }),
  delete: (endpoint, options) => request(endpoint, { ...options, method: 'DELETE' }),
  request,
  performTokenRefresh,
  setAccessToken,
  getAccessToken,
  hasSessionHint,
  setSessionHint,
  broadcastAuthEvent,
};

export default apiClient;
