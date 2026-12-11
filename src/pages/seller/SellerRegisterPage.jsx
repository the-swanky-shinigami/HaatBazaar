// src/pages/seller/SellerRegisterPage.jsx
import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Store, Eye, EyeOff, AlertCircle, ArrowLeft, ArrowRight, CheckCircle2 } from 'lucide-react';
import { CATEGORIES } from '../../lib/constants';
import { useSellerAuth } from '../../hooks/useSellerAuth';

export default function SellerRegisterPage() {
  const navigate = useNavigate();
  const { register, isAuthenticated } = useSellerAuth();

  const [form, setForm] = useState({
    name: '',
    owner_name: '',
    phone: '',
    pin: '',
    confirmPin: '',
    category: 'groceries',
    hamlet_ward: '',
    landmark: '',
    upi_id: '',
  });
  const [showPin, setShowPin] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/seller/dashboard', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  const updateField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.name.trim().length < 2) {
      setError('Please enter your shop name (at least 2 characters).');
      return;
    }
    if (form.owner_name.trim().length < 2) {
      setError('Please enter owner full name.');
      return;
    }
    if (form.phone.length !== 10) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (!/^\d{4,6}$/.test(form.pin)) {
      setError('Please choose a 4 to 6 digit numeric PIN.');
      return;
    }
    if (form.pin !== form.confirmPin) {
      setError('PINs do not match. Please re-enter the same PIN.');
      return;
    }
    if (form.hamlet_ward.trim().length < 2) {
      setError('Please enter your village, hamlet, or ward name.');
      return;
    }

    setSubmitting(true);
    try {
      await register({
        name: form.name.trim(),
        owner_name: form.owner_name.trim(),
        phone: form.phone,
        pin: form.pin,
        category: form.category,
        hamlet_ward: form.hamlet_ward.trim(),
        landmark: form.landmark.trim() || null,
        upi_id: form.upi_id.trim() || null,
      });
      navigate('/seller/payment', { replace: true });
    } catch (err) {
      setError(err.message || 'Could not register shop. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto space-y-5 py-2 pb-10">
      <Link
        to="/seller/login"
        className="inline-flex items-center space-x-2 text-xs font-semibold text-slate-500 hover:text-orange-600 transition"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Seller Login</span>
      </Link>

      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
        <div className="space-y-1.5">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-orange-50 text-orange-700 text-xs font-bold border border-orange-100">
            <Store className="w-3.5 h-3.5" />
            <span>Step 1 of 2 • Shop Registration</span>
          </div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight">Register Your Shop</h2>
          <p className="text-xs sm:text-sm text-slate-500">
            अपनी दुकान जोड़ें • Reach customers in your village for just ₹99/month.
          </p>
        </div>

        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-700 px-4 py-3 rounded-2xl text-xs sm:text-sm flex items-start space-x-2.5">
            <AlertCircle className="w-4 h-4 text-rose-500 flex-shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Shop Name */}
          <div className="space-y-1">
            <label className="block text-xs font-bold text-slate-700">
              Shop Name / दुकान का नाम *
            </label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => updateField('name', e.target.value)}
              placeholder="e.g. Ramesh Kirana Store"
              required
              className="w-full px-4 py-3 bg-slate-50 focus:bg-white rounded-2xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 text-sm sm:text-base"
            />
          </div>

          {/* Owner Name */}
          <div className="space-y-1">
            <label className="block text-xs font-bold text-slate-700">
              Owner Name / मालिक का नाम *
            </label>
            <input
              type="text"
              value={form.owner_name}
              onChange={(e) => updateField('owner_name', e.target.value)}
              placeholder="e.g. Ramesh Kumar"
              required
              className="w-full px-4 py-3 bg-slate-50 focus:bg-white rounded-2xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 text-sm sm:text-base"
            />
          </div>

          {/* Mobile Number */}
          <div className="space-y-1">
            <label className="block text-xs font-bold text-slate-700">
              Mobile Number (Call & WhatsApp + Login) *
            </label>
            <input
              type="tel"
              inputMode="numeric"
              maxLength={10}
              value={form.phone}
              onChange={(e) => updateField('phone', e.target.value.replace(/\D/g, ''))}
              placeholder="10-digit mobile number"
              required
              className="w-full px-4 py-3 bg-slate-50 focus:bg-white rounded-2xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 text-sm sm:text-base tracking-wide font-medium"
            />
          </div>

          {/* PIN & Confirm PIN */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-xs font-bold text-slate-700">
                Create PIN (4–6 digits) *
              </label>
              <div className="relative">
                <input
                  type={showPin ? 'text' : 'password'}
                  inputMode="numeric"
                  maxLength={6}
                  value={form.pin}
                  onChange={(e) => updateField('pin', e.target.value.replace(/\D/g, ''))}
                  placeholder="e.g. 1234"
                  required
                  className="w-full px-4 pr-10 py-3 bg-slate-50 focus:bg-white rounded-2xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 text-sm sm:text-base font-bold tracking-widest"
                />
                <button
                  type="button"
                  onClick={() => setShowPin(!showPin)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400"
                >
                  {showPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-bold text-slate-700">
                Confirm PIN *
              </label>
              <input
                type={showPin ? 'text' : 'password'}
                inputMode="numeric"
                maxLength={6}
                value={form.confirmPin}
                onChange={(e) => updateField('confirmPin', e.target.value.replace(/\D/g, ''))}
                placeholder="Re-enter PIN"
                required
                className="w-full px-4 py-3 bg-slate-50 focus:bg-white rounded-2xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 text-sm sm:text-base font-bold tracking-widest"
              />
            </div>
          </div>

          {/* Category */}
          <div className="space-y-1">
            <label className="block text-xs font-bold text-slate-700">
              Shop Category / श्रेणी *
            </label>
            <select
              value={form.category}
              onChange={(e) => updateField('category', e.target.value)}
              className="w-full px-4 py-3 bg-slate-50 focus:bg-white rounded-2xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 text-sm sm:text-base font-medium"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.emoji} {cat.label} ({cat.labelHi})
                </option>
              ))}
            </select>
          </div>

          {/* Hamlet / Ward */}
          <div className="space-y-1">
            <label className="block text-xs font-bold text-slate-700">
              Village / Hamlet / Ward *
            </label>
            <input
              type="text"
              value={form.hamlet_ward}
              onChange={(e) => updateField('hamlet_ward', e.target.value)}
              placeholder="e.g. Ward 4, Rampur Chowk"
              required
              className="w-full px-4 py-3 bg-slate-50 focus:bg-white rounded-2xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 text-sm sm:text-base"
            />
          </div>

          {/* Landmark & Optional UPI */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-xs font-bold text-slate-700">
                Nearby Landmark (Optional)
              </label>
              <input
                type="text"
                value={form.landmark}
                onChange={(e) => updateField('landmark', e.target.value)}
                placeholder="e.g. Near Shiv Temple"
                className="w-full px-4 py-3 bg-slate-50 focus:bg-white rounded-2xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 text-sm"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-bold text-slate-700">
                Your Shop UPI ID (Optional)
              </label>
              <input
                type="text"
                value={form.upi_id}
                onChange={(e) => updateField('upi_id', e.target.value)}
                placeholder="e.g. shop@ybl"
                className="w-full px-4 py-3 bg-slate-50 focus:bg-white rounded-2xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 px-4 bg-orange-600 hover:bg-orange-700 disabled:opacity-60 text-white font-bold rounded-2xl shadow-sm transition active:scale-[0.99] flex items-center justify-center space-x-2 text-base mt-2"
          >
            <span>{submitting ? 'Creating Shop...' : 'Register & Continue to Payment'}</span>
            {!submitting && <ArrowRight className="w-4 h-4" />}
          </button>
        </form>

        <div className="pt-3 border-t border-slate-100 text-center">
          <p className="text-xs text-slate-500">
            Already registered?{' '}
            <Link to="/seller/login" className="text-orange-600 font-bold hover:underline">
              Login here
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
