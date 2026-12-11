// src/pages/seller/SellerDashboard.jsx
import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Store,
  RefreshCw,
  Plus,
  Edit3,
  Trash2,
  LogOut,
  ExternalLink,
  CheckCircle2,
  Clock,
  AlertTriangle,
  CreditCard,
  Package,
  MapPin,
  AlertCircle,
} from 'lucide-react';
import { api } from '../../lib/api';
import { useSellerAuth } from '../../hooks/useSellerAuth';
import { formatPrice, getCategoryMeta } from '../../lib/formatters';
import FreshnessBadge from '../../components/FreshnessBadge';

function formatExpiryDate(dateStr) {
  if (!dateStr) return null;
  const normalized = dateStr.includes('T') ? dateStr : dateStr.replace(' ', 'T') + 'Z';
  const date = new Date(normalized);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export default function SellerDashboard() {
  const navigate = useNavigate();
  const { shop, subscription, logout, refreshProfile, updateLocalShop } = useSellerAuth();

  const [items, setItems] = useState([]);
  const [loadingItems, setLoadingItems] = useState(true);
  const [refreshingShop, setRefreshingShop] = useState(false);
  const [refreshedBanner, setRefreshedBanner] = useState(false);
  const [togglingIds, setTogglingIds] = useState({});
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState('');

  const loadDashboardData = useCallback(async () => {
    setLoadingItems(true);
    setError('');
    try {
      const [itemsRes] = await Promise.all([
        api.get('/sellers/items'),
        refreshProfile().catch(() => {}),
      ]);
      setItems(itemsRes?.items || []);
    } catch (err) {
      setError(err.message || 'Could not load your items.');
    } finally {
      setLoadingItems(false);
    }
  }, [refreshProfile]);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  const handleMarkOpenToday = async () => {
    setRefreshingShop(true);
    setError('');
    try {
      const res = await api.patch('/sellers/refresh');
      if (res?.last_active_at && shop) {
        updateLocalShop({ ...shop, last_active_at: res.last_active_at });
      }
      setRefreshedBanner(true);
      setTimeout(() => setRefreshedBanner(false), 3500);
    } catch (err) {
      setError(err.message || 'Failed to update shop status.');
    } finally {
      setRefreshingShop(false);
    }
  };

  const handleToggleStock = async (item) => {
    const nextStock = item.is_in_stock === 1 ? 0 : 1;
    setTogglingIds((prev) => ({ ...prev, [item.id]: true }));
    setError('');

    // Optimistic update
    setItems((prev) =>
      prev.map((it) => (it.id === item.id ? { ...it, is_in_stock: nextStock } : it))
    );

    try {
      const res = await api.patch(`/sellers/items/${item.id}/stock`, {
        is_in_stock: nextStock,
      });
      if (res?.item) {
        setItems((prev) => prev.map((it) => (it.id === item.id ? res.item : it)));
      }
    } catch (err) {
      // Rollback on failure
      setItems((prev) =>
        prev.map((it) => (it.id === item.id ? { ...it, is_in_stock: item.is_in_stock } : it))
      );
      setError(err.message || 'Could not update stock status.');
    } finally {
      setTogglingIds((prev) => ({ ...prev, [item.id]: false }));
    }
  };

  const handleDeleteItem = async (itemId) => {
    setDeletingId(itemId);
    setError('');
    try {
      await api.delete(`/sellers/items/${itemId}`);
      setItems((prev) => prev.filter((it) => it.id !== itemId));
      setConfirmDeleteId(null);
    } catch (err) {
      setError(err.message || 'Could not delete item.');
    } finally {
      setDeletingId(null);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/seller/login', { replace: true });
  };

  const category = getCategoryMeta(shop?.category);
  const expiryDisplay = formatExpiryDate(shop?.subscription_expires_at);
  const inStockCount = items.filter((i) => i.is_in_stock === 1).length;

  const statusStyles = {
    active: {
      badge: 'bg-emerald-100 text-emerald-800 border-emerald-200',
      label: 'Active / सक्रिय',
    },
    pending: {
      badge: 'bg-amber-100 text-amber-800 border-amber-200',
      label: 'Pending Approval / लंबित',
    },
    expired: {
      badge: 'bg-slate-200 text-slate-700 border-slate-300',
      label: 'Expired / समाप्त',
    },
    suspended: {
      badge: 'bg-rose-100 text-rose-800 border-rose-200',
      label: 'Suspended / निलंबित',
    },
  };
  const currentStatus = statusStyles[shop?.status] || statusStyles.pending;

  return (
    <div className="space-y-6 pb-12">
      {/* Top Seller Header Card */}
      <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-xl text-xs font-semibold bg-orange-50 text-orange-700 border border-orange-100">
                <span>{category.emoji}</span>
                <span>{category.label}</span>
              </span>
              <span
                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold border ${currentStatus.badge}`}
              >
                {currentStatus.label}
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight pt-1">
              {shop?.name}
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-orange-500 flex-shrink-0" />
              <span>
                {shop?.hamlet_ward}
                {shop?.landmark ? ` • ${shop.landmark}` : ''}
              </span>
            </p>
            {shop?.status === 'active' && expiryDisplay && (
              <p className="text-xs text-emerald-700 font-semibold">
                Valid until {expiryDisplay}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 transition active:scale-95 flex-shrink-0"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Logout</span>
          </button>
        </div>

        {/* Public Listing Quick Link */}
        {shop?.status === 'active' && (
          <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-500">Your shop is visible to village buyers.</span>
            <Link
              to={`/shop/${shop.id}`}
              className="inline-flex items-center space-x-1 font-bold text-orange-600 hover:text-orange-700 hover:underline"
            >
              <span>View Public Page</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>
        )}
      </div>

      {/* Subscription / Activation Banners */}
      {shop?.status === 'pending' && !subscription && (
        <div className="bg-amber-50 border border-amber-200 rounded-3xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start space-x-3">
            <AlertTriangle className="w-6 h-6 text-amber-600 flex-shrink-0 mt-0.5" />
            <div className="text-xs sm:text-sm text-amber-900 space-y-0.5">
              <p className="font-bold">Activation Payment Pending (₹99 / 30 days)</p>
              <p className="text-amber-800">
                Complete your UPI payment and enter your UTR number so customers can see your shop.
              </p>
            </div>
          </div>
          <Link
            to="/seller/payment"
            className="inline-flex items-center justify-center space-x-2 px-4 py-2.5 bg-amber-600 hover:bg-amber-700 text-white text-xs sm:text-sm font-bold rounded-2xl shadow-sm transition whitespace-nowrap"
          >
            <CreditCard className="w-4 h-4" />
            <span>Pay ₹99 Now</span>
          </Link>
        </div>
      )}

      {shop?.status === 'pending' && subscription?.status === 'under_review' && (
        <div className="bg-blue-50 border border-blue-200 rounded-3xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start space-x-3">
            <Clock className="w-6 h-6 text-blue-600 flex-shrink-0 mt-0.5" />
            <div className="text-xs sm:text-sm text-blue-900 space-y-0.5">
              <p className="font-bold">Payment Under Admin Review</p>
              <p className="text-blue-800">
                UTR <span className="font-mono font-bold">{subscription.utr_number}</span> submitted.
                Your listing will go live once verified (within 24 hrs). You can add your items below now!
              </p>
            </div>
          </div>
          <Link
            to="/seller/payment"
            className="text-xs font-bold text-blue-700 hover:underline whitespace-nowrap"
          >
            Payment Details →
          </Link>
        </div>
      )}

      {subscription?.status === 'rejected' && shop?.status !== 'active' && (
        <div className="bg-rose-50 border border-rose-200 rounded-3xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start space-x-3">
            <AlertCircle className="w-6 h-6 text-rose-600 flex-shrink-0 mt-0.5" />
            <div className="text-xs sm:text-sm text-rose-900 space-y-0.5">
              <p className="font-bold">Payment UTR Rejected</p>
              <p className="text-rose-800">
                {subscription.rejection_reason || 'Submitted UTR could not be verified.'}
              </p>
            </div>
          </div>
          <Link
            to="/seller/payment"
            className="inline-flex items-center justify-center space-x-2 px-4 py-2.5 bg-rose-600 hover:bg-rose-700 text-white text-xs sm:text-sm font-bold rounded-2xl shadow-sm transition whitespace-nowrap"
          >
            <CreditCard className="w-4 h-4" />
            <span>Submit New UTR</span>
          </Link>
        </div>
      )}

      {(shop?.status === 'expired' || shop?.status === 'suspended') && (
        <div className="bg-rose-50 border border-rose-200 rounded-3xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start space-x-3">
            <AlertTriangle className="w-6 h-6 text-rose-600 flex-shrink-0 mt-0.5" />
            <div className="text-xs sm:text-sm text-rose-900 space-y-0.5">
              <p className="font-bold">
                {shop.status === 'expired' ? 'Subscription Expired' : 'Shop Currently Suspended'}
              </p>
              <p className="text-rose-800">
                Renew your 30-day subscription via UPI to appear in customer searches.
              </p>
            </div>
          </div>
          <Link
            to="/seller/payment"
            className="inline-flex items-center justify-center space-x-2 px-4 py-2.5 bg-orange-600 hover:bg-orange-700 text-white text-xs sm:text-sm font-bold rounded-2xl shadow-sm transition whitespace-nowrap"
          >
            <CreditCard className="w-4 h-4" />
            <span>Renew (₹99)</span>
          </Link>
        </div>
      )}

      {/* HERO ACTION: Daily "Mark Shop as Open Today" Button */}
      <div className="bg-gradient-to-br from-emerald-600 to-green-700 rounded-3xl p-6 text-white shadow-md space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-100">
              Daily Status Check-in
            </p>
            <h3 className="text-lg sm:text-xl font-black tracking-tight">
              Tell customers your shop is open today!
            </h3>
          </div>
          <FreshnessBadge lastActiveAt={shop?.last_active_at} className="bg-white/95" />
        </div>

        <button
          type="button"
          onClick={handleMarkOpenToday}
          disabled={refreshingShop}
          className="w-full py-4 px-5 bg-white hover:bg-emerald-50 disabled:opacity-80 text-emerald-800 font-black text-base sm:text-lg rounded-2xl shadow-md transition active:scale-[0.98] flex items-center justify-center space-x-3"
        >
          <RefreshCw className={`w-5 h-5 text-emerald-600 ${refreshingShop ? 'animate-spin' : ''}`} />
          <span>
            {refreshingShop
              ? 'Updating Status...'
              : 'MARK SHOP AS OPEN TODAY • आज दुकान खुली है'}
          </span>
        </button>

        {refreshedBanner && (
          <div className="bg-emerald-800/60 border border-emerald-400/40 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-semibold flex items-center space-x-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-200 flex-shrink-0" />
            <span>Updated! Your shop now appears at the top with "Updated Today".</span>
          </div>
        )}
      </div>

      {/* Error Alert */}
      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 px-4 py-3 rounded-2xl text-xs sm:text-sm flex items-start space-x-2">
          <AlertCircle className="w-4 h-4 text-rose-500 flex-shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Inventory Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3 bg-white p-4 sm:p-5 rounded-3xl border border-slate-200 shadow-sm">
          <div>
            <h3 className="text-lg font-black text-slate-900 tracking-tight flex items-center gap-2">
              <Package className="w-5 h-5 text-orange-600" />
              <span>Your Inventory</span>
              <span className="bg-slate-100 text-slate-700 text-xs px-2.5 py-0.5 rounded-full font-bold">
                {items.length}
              </span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {inStockCount} in stock • Tap switch to update stock immediately
            </p>
          </div>

          <Link
            to="/seller/items/new"
            className="inline-flex items-center space-x-1.5 px-4 py-2.5 bg-orange-600 hover:bg-orange-700 text-white text-xs sm:text-sm font-bold rounded-2xl shadow-sm transition active:scale-95 whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Add Item</span>
          </Link>
        </div>

        {/* Item List */}
        {loadingItems ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-white p-4 rounded-2xl border border-slate-200 animate-pulse h-20" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="bg-white rounded-3xl p-8 border border-slate-200 text-center space-y-4 shadow-sm">
            <div className="w-14 h-14 bg-orange-50 text-orange-600 rounded-2xl flex items-center justify-center mx-auto">
              <Store className="w-7 h-7" />
            </div>
            <div>
              <h4 className="text-base font-bold text-slate-800">No items added yet</h4>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                Add products you sell (e.g., Dal, Rice, Seeds, Milk) so village customers can check prices and availability.
              </p>
            </div>
            <Link
              to="/seller/items/new"
              className="inline-flex items-center space-x-2 px-5 py-3 bg-orange-600 hover:bg-orange-700 text-white text-sm font-bold rounded-2xl shadow-sm transition"
            >
              <Plus className="w-4 h-4" />
              <span>Add Your First Item / पहला सामान जोड़ें</span>
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {items.map((item) => {
              const isInStock = item.is_in_stock === 1;
              const isToggling = Boolean(togglingIds[item.id]);
              const isConfirmingDelete = confirmDeleteId === item.id;

              return (
                <div
                  key={item.id}
                  className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <h4
                      className={`text-base font-bold truncate ${
                        isInStock ? 'text-slate-900' : 'text-slate-400 line-through'
                      }`}
                    >
                      {item.name}
                    </h4>
                    <p className="text-sm font-semibold text-orange-600 mt-0.5">
                      {formatPrice(item.price, item.unit)}
                    </p>
                  </div>

                  {/* Quick Actions */}
                  <div className="flex items-center justify-between sm:justify-end gap-2 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                    {/* Tactile Stock Toggle Pill */}
                    <button
                      type="button"
                      disabled={isToggling}
                      onClick={() => handleToggleStock(item)}
                      className={`inline-flex items-center space-x-2 px-3.5 py-2 rounded-xl text-xs font-bold border transition active:scale-95 ${
                        isInStock
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                          : 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
                      }`}
                    >
                      <span
                        className={`w-2.5 h-2.5 rounded-full ${
                          isInStock ? 'bg-emerald-500' : 'bg-rose-500'
                        }`}
                      />
                      <span>{isInStock ? 'In Stock' : 'Out of Stock'}</span>
                    </button>

                    <div className="flex items-center space-x-1.5">
                      <Link
                        to={`/seller/items/${item.id}/edit`}
                        state={{ item }}
                        className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition"
                        title="Edit Item"
                        aria-label={`Edit ${item.name}`}
                      >
                        <Edit3 className="w-4 h-4" />
                      </Link>

                      {isConfirmingDelete ? (
                        <div className="flex items-center space-x-1">
                          <button
                            type="button"
                            disabled={deletingId === item.id}
                            onClick={() => handleDeleteItem(item.id)}
                            className="px-2.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition"
                          >
                            {deletingId === item.id ? '...' : 'Delete'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2 py-1.5 rounded-xl bg-slate-100 text-slate-600 text-xs font-semibold"
                          >
                            No
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(item.id)}
                          className="p-2 rounded-xl bg-slate-100 hover:bg-rose-100 text-slate-500 hover:text-rose-600 transition"
                          title="Delete Item"
                          aria-label={`Delete ${item.name}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
