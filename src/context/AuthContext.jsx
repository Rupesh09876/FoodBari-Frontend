import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  apiClient,
  setAccessToken,
  getAccessToken,
  hasSessionHint,
  setSessionHint,
  performTokenRefresh,
  broadcastAuthEvent,
  onAuthFailure,
  onTokenRefreshed,
} from '../services/apiClient';

const AuthContext = createContext(null);

/**
 * Normalizes backend user structure with UI display fallbacks
 * to ensure customer pages (Dashboard, Header, Profile) render safely.
 */
function formatUserForDisplay(backendUser) {
  if (!backendUser) return null;
  return {
    ...backendUser,
    name: backendUser.name || (backendUser.email ? backendUser.email.split('@')[0] : 'Customer'),
    avatar: backendUser.avatarUrl || backendUser.avatar || null,
    stats: {
      totalOrders: 0,
      favoriteRestaurants: 0,
      savedAddresses: 0,
      avgRating: null,
    },
  };
}

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  // Derived real authentication state
  const isAuthenticated = Boolean(currentUser && getAccessToken());

  /**
   * Log in using email or phone identifier.
   */
  const login = useCallback(async (identifier, password) => {
    // Clear any previous session state so request is pristine
    setAccessToken(null);
    setCurrentUser(null);

    const res = await apiClient.post('/auth/login', {
      identifier: identifier.trim(),
      password,
    });

    const user = res.data?.user;
    const token = res.data?.accessToken;

    if (token) {
      setAccessToken(token);
      broadcastAuthEvent({ type: 'LOGIN_SUCCESS', accessToken: token, user });
    }

    const formatted = formatUserForDisplay(user);
    setCurrentUser(formatted);
    return formatted;
  }, []);

  /**
   * Register a new customer.
   * Strictly transmits { email, phone, password } conforming to backend registerSchema.
   */
  const register = useCallback(async (formData) => {
    const res = await apiClient.post('/auth/register', {
      email: formData.email.trim(),
      phone: formData.phone.trim(),
      password: formData.password,
    });

    const user = res.data?.user;
    const token = res.data?.accessToken;

    if (token) {
      setAccessToken(token);
      broadcastAuthEvent({ type: 'LOGIN_SUCCESS', accessToken: token, user });
    }

    const formatted = formatUserForDisplay(user);
    setCurrentUser(formatted);
    return formatted;
  }, []);

  /**
   * Log out and invalidate sessions.
   */
  const logout = useCallback(async () => {
    try {
      await apiClient.post('/auth/logout');
    } catch (e) {
      console.warn('[AuthContext] Server logout notification failed:', e.message);
    } finally {
      setSessionHint(false);
      setAccessToken(null);
      setCurrentUser(null);
      broadcastAuthEvent({ type: 'LOGOUT' });
    }
  }, []);

  /**
   * Refreshes the session using the HTTP-only cookie through the singleton mutex.
   */
  const refreshSession = useCallback(async () => {
    try {
      const result = await performTokenRefresh();
      const user = result.user;
      const formatted = formatUserForDisplay(user);
      setCurrentUser(formatted);
      return formatted;
    } catch (err) {
      setSessionHint(false);
      setAccessToken(null);
      setCurrentUser(null);
      throw err;
    }
  }, []);

  /**
   * Fetches the current authenticated user's profile from GET /auth/me.
   */
  const getCurrentUser = useCallback(async () => {
    try {
      const res = await apiClient.get('/auth/me');
      const user = res.data?.user;
      const formatted = formatUserForDisplay(user);
      setCurrentUser(formatted);
      return formatted;
    } catch (err) {
      return currentUser;
    }
  }, [currentUser]);

  /**
   * Updates customer profile details (name, phone) on backend and state.
   */
  const updateUserProfile = useCallback(async (newDetails) => {
    const payload = {};
    if (newDetails.name !== undefined) payload.name = newDetails.name.trim();
    if (newDetails.phone !== undefined) payload.phone = newDetails.phone.trim();

    const res = await apiClient.patch('/auth/profile', payload);
    const user = res.data?.user;
    const formatted = formatUserForDisplay(user);
    setCurrentUser(formatted);
    return formatted;
  }, []);

  /**
   * Uploads and updates customer profile avatar.
   */
  const uploadAvatar = useCallback(async (file) => {
    const formData = new FormData();
    formData.append('avatar', file);

    const res = await apiClient.post('/auth/profile/avatar', formData);
    const user = res.data?.user;
    const formatted = formatUserForDisplay(user);
    setCurrentUser(formatted);
    return formatted;
  }, []);

  /**
   * Removes customer profile avatar.
   */
  const removeAvatar = useCallback(async () => {
    const res = await apiClient.delete('/auth/profile/avatar');
    const user = res.data?.user;
    const formatted = formatUserForDisplay(user);
    setCurrentUser(formatted);
    return formatted;
  }, []);

  // Application initialization & silent session restoration
  useEffect(() => {
    let isMounted = true;

    // Purge legacy mock keys from localStorage
    localStorage.removeItem('foodbari_user_session');
    localStorage.removeItem('foodbari_is_authenticated');

    async function initSession() {
      // If user has no active session hint, they are a guest.
      // Transition immediately to unauthenticated state with zero 401 network requests.
      if (!hasSessionHint()) {
        if (isMounted) {
          setAccessToken(null);
          setCurrentUser(null);
          setIsLoading(false);
        }
        return;
      }

      setIsLoading(true);
      try {
        const result = await performTokenRefresh();
        if (isMounted && result?.user) {
          setCurrentUser(formatUserForDisplay(result.user));
        }
      } catch (err) {
        // Normal if session expired or token revoked
        if (isMounted) {
          setSessionHint(false);
          setAccessToken(null);
          setCurrentUser(null);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    // Subscribe to ApiClient background events
    const unsubAuthFailure = onAuthFailure(() => {
      if (isMounted) {
        setSessionHint(false);
        setAccessToken(null);
        setCurrentUser(null);
      }
    });

    const unsubTokenRefreshed = onTokenRefreshed((_token, user) => {
      if (isMounted && user) {
        setCurrentUser(formatUserForDisplay(user));
      }
    });

    initSession();

    return () => {
      isMounted = false;
      unsubAuthFailure();
      unsubTokenRefreshed();
    };
  }, []);

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        isAuthenticated,
        isLoading,
        login,
        register,
        logout,
        getCurrentUser,
        refreshSession,
        updateUserProfile,
        uploadAvatar,
        removeAvatar,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

export default AuthContext;
