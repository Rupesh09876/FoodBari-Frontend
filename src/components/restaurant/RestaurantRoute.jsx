import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { AlertCircle } from 'lucide-react';

/**
 * Route Guard strictly enforcing RESTAURANT_OWNER or RESTAURANT_MANAGER roles
 * and verifying that the user is assigned to a valid restaurant tenant.
 */
export default function RestaurantRoute({ children }) {
  const { isAuthenticated, isLoading, currentUser } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-slate-900 space-y-4">
        <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-sm font-bold text-slate-300 tracking-wide">
          Verifying Kitchen Staff Authorization...
        </p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // Cross-role redirect enforcement
  if (currentUser?.role === 'ADMIN') {
    return <Navigate to="/admin" replace />;
  }

  if (currentUser?.role === 'CUSTOMER') {
    return <Navigate to="/dashboard" replace />;
  }

  if (
    currentUser?.role !== 'RESTAURANT_OWNER' &&
    currentUser?.role !== 'RESTAURANT_MANAGER'
  ) {
    return <Navigate to="/login" replace />;
  }

  // Ensure restaurant tenant is assigned
  if (!currentUser?.restaurantId) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center p-6 text-white text-center">
        <div className="max-w-md bg-slate-800 rounded-3xl p-8 border border-slate-700 space-y-4 shadow-2xl">
          <div className="w-16 h-16 rounded-full bg-rose-500/10 text-rose-500 flex items-center justify-center mx-auto">
            <AlertCircle size={32} />
          </div>
          <h2 className="text-xl font-black">No Restaurant Assigned</h2>
          <p className="text-xs text-slate-400 leading-relaxed font-medium">
            Your staff account has not been assigned to a restaurant tenant. Please contact the platform administrator to provision your kitchen link.
          </p>
        </div>
      </div>
    );
  }

  return children;
}

