// src/components/ProtectedRoute.jsx
import React from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useSellerAuth } from '../hooks/useSellerAuth';

export default function ProtectedRoute({ role = 'seller', children }) {
  const location = useLocation();
  const { isAuthenticated, loading } = useSellerAuth();

  if (role === 'seller') {
    if (loading) {
      return (
        <div className="flex flex-col items-center justify-center py-20 space-y-3">
          <div className="w-10 h-10 border-4 border-orange-200 border-t-orange-600 rounded-full animate-spin"></div>
          <p className="text-sm font-medium text-slate-500">Loading your shop...</p>
        </div>
      );
    }

    if (!isAuthenticated) {
      return <Navigate to="/seller/login" state={{ from: location }} replace />;
    }
  }

  return children ? children : <Outlet />;
}
