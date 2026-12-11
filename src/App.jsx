// src/App.jsx
import React from 'react';
import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';
import { Shield, ArrowLeft } from 'lucide-react';
import { SellerAuthProvider } from './context/SellerAuthContext';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import HomePage from './pages/customer/HomePage';
import ShopDetailPage from './pages/customer/ShopDetailPage';
import SellerLoginPage from './pages/seller/SellerLoginPage';
import SellerRegisterPage from './pages/seller/SellerRegisterPage';
import SellerPaymentPage from './pages/seller/SellerPaymentPage';
import SellerDashboard from './pages/seller/SellerDashboard';
import SellerItemForm from './pages/seller/SellerItemForm';

function AdminPlaceholderPortal() {
  return (
    <div className="bg-white rounded-3xl p-8 sm:p-12 border border-slate-200 text-center space-y-4 max-w-md mx-auto my-12 shadow-sm">
      <div className="w-16 h-16 bg-orange-50 text-orange-600 rounded-3xl flex items-center justify-center mx-auto shadow-inner">
        <Shield className="w-8 h-8" />
      </div>
      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-orange-600 bg-orange-50 px-2.5 py-1 rounded-full border border-orange-100">
          Phase 4
        </span>
        <h3 className="text-xl font-bold text-slate-900 mt-3">Admin Portal</h3>
        <p className="text-sm text-slate-500 mt-2">
          This portal will be unlocked in Phase 4 implementation.
        </p>
      </div>
      <Link
        to="/"
        className="inline-flex items-center space-x-2 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-xl transition shadow-sm active:scale-95"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Return to Marketplace</span>
      </Link>
    </div>
  );
}

export default function App() {
  return (
    <SellerAuthProvider>
      <BrowserRouter>
        <Layout>
          <Routes>
            {/* Public Customer Routes */}
            <Route path="/" element={<HomePage />} />
            <Route path="/shop/:id" element={<ShopDetailPage />} />

            {/* Seller Public Routes */}
            <Route path="/seller/login" element={<SellerLoginPage />} />
            <Route path="/seller/register" element={<SellerRegisterPage />} />

            {/* Protected Seller Routes */}
            <Route element={<ProtectedRoute role="seller" />}>
              <Route path="/seller/payment" element={<SellerPaymentPage />} />
              <Route path="/seller/dashboard" element={<SellerDashboard />} />
              <Route path="/seller/items/new" element={<SellerItemForm />} />
              <Route path="/seller/items/:itemId/edit" element={<SellerItemForm />} />
            </Route>

            {/* Admin Placeholder (Phase 4) */}
            <Route path="/admin/*" element={<AdminPlaceholderPortal />} />
            <Route path="/admin" element={<AdminPlaceholderPortal />} />

            {/* Catch-all */}
            <Route
              path="*"
              element={
                <div className="bg-white rounded-3xl p-12 border border-slate-200 text-center space-y-4 my-8">
                  <h3 className="text-xl font-bold text-slate-800">Page Not Found</h3>
                  <p className="text-sm text-slate-500">The requested page does not exist.</p>
                  <Link
                    to="/"
                    className="inline-flex items-center space-x-2 px-4 py-2 bg-orange-600 text-white text-xs font-bold rounded-xl"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Back to Home</span>
                  </Link>
                </div>
              }
            />
          </Routes>
        </Layout>
      </BrowserRouter>
    </SellerAuthProvider>
  );
}
