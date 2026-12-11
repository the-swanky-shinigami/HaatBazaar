// src/pages/seller/SellerLoginPage.jsx
import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Store, Phone, Lock, Eye, EyeOff, ArrowRight, AlertCircle, ArrowLeft } from 'lucide-react';
import { useSellerAuth } from '../../hooks/useSellerAuth';

export default function SellerLoginPage() {
  const navigate = useNavigate();
  const { login, isAuthenticated } = useSellerAuth();

  const [phone, setPhone] = useState('');
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/seller/dashboard', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const cleanPhone = phone.replace(/\D/g, '');
    if (cleanPhone.length !== 10) {
      setError('Please enter your 10-digit mobile number.');
      return;
    }
    if (pin.length < 4 || pin.length > 6) {
      setError('Please enter your 4 to 6 digit PIN.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await login(cleanPhone, pin);
      if (res.shop?.status === 'pending' && !res.subscription) {
        navigate('/seller/payment', { replace: true });
      } else {
        navigate('/seller/dashboard', { replace: true });
      }
    } catch (err) {
      setError(err.message || 'Login failed. Check your mobile number and PIN.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto space-y-5 py-2">
      <Link
        to="/"
        className="inline-flex items-center space-x-2 text-xs font-semibold text-slate-500 hover:text-orange-600 transition"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Market / बाज़ार देखें</span>
      </Link>

      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
        <div className="text-center space-y-2">
          <div className="w-14 h-14 bg-orange-50 text-orange-600 rounded-2xl flex items-center justify-center mx-auto shadow-inner">
            <Store className="w-7 h-7" />
          </div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight">Seller Login</h2>
          <p className="text-xs sm:text-sm text-slate-500 font-medium">
            दुकानदार लॉग इन • Manage your shop & daily stock
          </p>
        </div>

        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-700 px-4 py-3 rounded-2xl text-xs sm:text-sm flex items-start space-x-2.5">
            <AlertCircle className="w-4 h-4 text-rose-500 flex-shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Mobile Number */}
          <div className="space-y-1.5">
            <label htmlFor="seller-phone" className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
              Mobile Number / मोबाइल नंबर
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <Phone className="w-4 h-4" />
              </div>
              <input
                id="seller-phone"
                type="tel"
                inputMode="numeric"
                maxLength={10}
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                placeholder="e.g. 9876543210"
                required
                className="w-full pl-10 pr-4 py-3 bg-slate-50 focus:bg-white text-slate-900 rounded-2xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 text-base font-medium tracking-wide"
              />
            </div>
          </div>

          {/* Secret PIN */}
          <div className="space-y-1.5">
            <label htmlFor="seller-pin" className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
              4–6 Digit PIN / पिन कोड
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <Lock className="w-4 h-4" />
              </div>
              <input
                id="seller-pin"
                type={showPin ? 'text' : 'password'}
                inputMode="numeric"
                maxLength={6}
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
                placeholder="••••"
                required
                className="w-full pl-10 pr-11 py-3 bg-slate-50 focus:bg-white text-slate-900 rounded-2xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 text-base font-bold tracking-widest"
              />
              <button
                type="button"
                onClick={() => setShowPin(!showPin)}
                className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600"
                aria-label={showPin ? 'Hide PIN' : 'Show PIN'}
              >
                {showPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 px-4 bg-orange-600 hover:bg-orange-700 disabled:opacity-60 text-white font-bold rounded-2xl shadow-sm transition active:scale-[0.99] flex items-center justify-center space-x-2 text-base"
          >
            <span>{submitting ? 'Signing in...' : 'Login / लॉग इन करें'}</span>
            {!submitting && <ArrowRight className="w-4 h-4" />}
          </button>
        </form>

        <div className="pt-4 border-t border-slate-100 text-center space-y-2">
          <p className="text-xs text-slate-500">New shopkeeper on HaatBazaar?</p>
          <Link
            to="/seller/register"
            className="inline-flex items-center justify-center w-full py-3 px-4 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold rounded-2xl border border-emerald-200 text-sm transition active:scale-[0.99]"
          >
            Register Your Shop (₹99/mo) • नई दुकान जोड़ें
          </Link>
        </div>
      </div>
    </div>
  );
}
