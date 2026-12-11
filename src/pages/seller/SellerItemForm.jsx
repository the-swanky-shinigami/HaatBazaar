// src/pages/seller/SellerItemForm.jsx
import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useParams, useLocation } from 'react-router-dom';
import { ArrowLeft, Save, Package, AlertCircle, Check } from 'lucide-react';
import { api } from '../../lib/api';
import { COMMON_UNITS } from '../../lib/constants';

export default function SellerItemForm() {
  const { itemId } = useParams();
  const isEditing = Boolean(itemId);
  const navigate = useNavigate();
  const location = useLocation();
  const stateItem = location.state?.item || null;

  const [name, setName] = useState(stateItem?.name || '');
  const [price, setPrice] = useState(
    stateItem?.price !== null && stateItem?.price !== undefined ? String(stateItem.price) : ''
  );
  const [unit, setUnit] = useState(stateItem?.unit || 'kg');
  const [isInStock, setIsInStock] = useState(
    stateItem ? stateItem.is_in_stock === 1 : true
  );

  const [loadingItem, setLoadingItem] = useState(isEditing && !stateItem);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Fallback fetch if user refreshes directly on /seller/items/:itemId/edit
  useEffect(() => {
    if (!isEditing || stateItem) return;

    let cancelled = false;
    api
      .get('/sellers/items')
      .then((res) => {
        if (cancelled) return;
        const found = (res?.items || []).find((i) => i.id === itemId);
        if (!found) {
          setError('Item not found.');
        } else {
          setName(found.name || '');
          setPrice(
            found.price !== null && found.price !== undefined ? String(found.price) : ''
          );
          setUnit(found.unit || '');
          setIsInStock(found.is_in_stock === 1);
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'Could not load item details.');
      })
      .finally(() => {
        if (!cancelled) setLoadingItem(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isEditing, itemId, stateItem]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('Please enter an item name.');
      return;
    }

    let numericPrice = null;
    if (price.trim() !== '') {
      numericPrice = Number(price);
      if (!Number.isFinite(numericPrice) || numericPrice < 0) {
        setError('Please enter a valid positive price, or leave blank for "Price on call".');
        return;
      }
    }

    const payload = {
      name: trimmedName,
      price: numericPrice,
      unit: unit.trim() || null,
      is_in_stock: isInStock ? 1 : 0,
    };

    setSubmitting(true);
    try {
      if (isEditing) {
        await api.patch(`/sellers/items/${itemId}`, payload);
      } else {
        await api.post('/sellers/items', payload);
      }
      navigate('/seller/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'Failed to save item.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingItem) {
    return (
      <div className="flex flex-col items-center justify-center py-20 space-y-3">
        <div className="w-9 h-9 border-4 border-orange-200 border-t-orange-600 rounded-full animate-spin"></div>
        <p className="text-sm text-slate-500 font-medium">Loading item details...</p>
      </div>
    );
  }

  return (
    <div className="max-w-lg mx-auto space-y-5 py-2 pb-10">
      <Link
        to="/seller/dashboard"
        className="inline-flex items-center space-x-2 text-xs font-semibold text-slate-500 hover:text-orange-600 transition"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Dashboard / वापस जाएं</span>
      </Link>

      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
        <div className="flex items-center space-x-3">
          <div className="p-3 bg-orange-50 text-orange-600 rounded-2xl">
            <Package className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              {isEditing ? 'Edit Item' : 'Add New Item'}
            </h2>
            <p className="text-xs text-slate-500">
              {isEditing ? 'सामान की जानकारी बदलें' : 'नया सामान अपनी दुकान में जोड़ें'}
            </p>
          </div>
        </div>

        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-700 px-4 py-3 rounded-2xl text-xs sm:text-sm flex items-start space-x-2">
            <AlertCircle className="w-4 h-4 text-rose-500 flex-shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Item Name */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
              Item Name / सामान का नाम *
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Desi Toor Dal, Buffalo Milk, Urea 45kg"
              required
              className="w-full px-4 py-3 bg-slate-50 focus:bg-white rounded-2xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 text-sm sm:text-base font-medium"
            />
          </div>

          {/* Price */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
              Price in ₹ (Optional)
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              inputMode="decimal"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="Leave blank for 'Price on call'"
              className="w-full px-4 py-3 bg-slate-50 focus:bg-white rounded-2xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 text-sm sm:text-base font-semibold"
            />
          </div>

          {/* Unit with quick-select chips */}
          <div className="space-y-2">
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
              Unit / माप (Optional)
            </label>
            <div className="flex flex-wrap gap-1.5">
              {COMMON_UNITS.map((u) => (
                <button
                  key={u}
                  type="button"
                  onClick={() => setUnit(u)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                    unit === u
                      ? 'bg-orange-600 text-white border-orange-600'
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {u}
                </button>
              ))}
            </div>
            <input
              type="text"
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              placeholder="Or type custom unit (e.g. strip, bag, bottle)"
              className="w-full px-4 py-2.5 bg-slate-50 focus:bg-white rounded-2xl border border-slate-200 focus:outline-none focus:border-orange-500 text-sm"
            />
          </div>

          {/* Stock Status */}
          <div className="space-y-2">
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
              Availability / स्टॉक स्थिति
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setIsInStock(true)}
                className={`py-3 px-4 rounded-2xl font-bold text-sm border flex items-center justify-center space-x-2 transition ${
                  isInStock
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {isInStock && <Check className="w-4 h-4" />}
                <span>In Stock • उपलब्ध</span>
              </button>
              <button
                type="button"
                onClick={() => setIsInStock(false)}
                className={`py-3 px-4 rounded-2xl font-bold text-sm border flex items-center justify-center space-x-2 transition ${
                  !isInStock
                    ? 'bg-rose-600 text-white border-rose-600 shadow-sm'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {!isInStock && <Check className="w-4 h-4" />}
                <span>Out of Stock • समाप्त</span>
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 px-4 bg-orange-600 hover:bg-orange-700 disabled:opacity-60 text-white font-bold rounded-2xl shadow-sm transition active:scale-[0.99] flex items-center justify-center space-x-2 text-base"
          >
            <Save className="w-4 h-4" />
            <span>{submitting ? 'Saving...' : isEditing ? 'Save Changes' : 'Add Item to Shop'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
