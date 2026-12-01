import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

/**
 * Route Guard strictly enforcing platform ADMIN role.
 * Non-authenticated requests are redirected to /login with state preserved.
 * Authenticated non-admin roles (e.g. CUSTOMER) are redirected to /dashboard.
 */
export default function AdminRoute({ children }) {
  const { isAuthenticated, isLoading, currentUser } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-slate-900 space-y-4">
        <div className="w-12 h-12 border-4 border-[#FF6500] border-t-transparent rounded-full animate-spin"></div>
        <p className="text-sm font-bold text-slate-300 tracking-wide">
          Verifying Admin Authorization...
        </p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (currentUser?.role !== 'ADMIN') {
    if (currentUser?.role === 'RESTAURANT_OWNER' || currentUser?.role === 'RESTAURANT_MANAGER') {
      return <Navigate to="/restaurant" replace />;
    }
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}

