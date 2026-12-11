// src/pages/seller/SellerPaymentPage.jsx
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  CreditCard,
  Copy,
  Check,
  Smartphone,
  AlertCircle,
  Clock,
  CheckCircle2,
  ArrowLeft,
  ArrowRight,
  XCircle,
} from 'lucide-react';
import { api } from '../../lib/api';
import { useSellerAuth } from '../../hooks/useSellerAuth';
import { SUBSCRIPTION_AMOUNT } from '../../lib/constants';

export default function SellerPaymentPage() {
  const navigate = useNavigate();
  const { shop, subscription, setSubscription, paymentConfig, refreshProfile } = useSellerAuth();

  const [utr, setUtr] = useState('');
  const [copied, setCopied] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const upiVpa = paymentConfig?.upi_vpa || 'haatbazaar@upi';
  const amount = paymentConfig?.amount || SUBSCRIPTION_AMOUNT;

  const upiIntentUrl = `upi://pay?pa=${encodeURIComponent(upiVpa)}&pn=${encodeURIComponent(
    'HaatBazaar'
  )}&am=${amount}&cu=INR&tn=${encodeURIComponent(`HaatBazaar_Reg_${shop?.phone || ''}`)}`;

  const handleCopyUpi = async () => {
    try {
      await navigator.clipboard.writeText(upiVpa);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored
    }
  };

  const handleSubmitUtr = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    const cleanUtr = utr.replace(/\s+/g, '').toUpperCase();
    if (!/^[A-Z0-9]{10,22}$/.test(cleanUtr)) {
      setError('Please enter a valid 12-digit UPI UTR / Reference number.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post('/sellers/submit-payment', {
        utr_number: cleanUtr,
        amount,
      });
      setSubscription(res.subscription);
      setSuccessMsg(res.message || 'Payment submitted for verification!');
      setUtr('');
      refreshProfile().catch(() => {});
    } catch (err) {
      setError(err.message || 'Could not submit UTR. Please verify the number and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const isUnderReview = subscription?.status === 'under_review';
  const isRejected = subscription?.status === 'rejected';
  const isActive = shop?.status === 'active';

  return (
    <div className="max-w-lg mx-auto space-y-5 py-2 pb-10">
      <div className="flex items-center justify-between">
        <Link
          to="/seller/dashboard"
          className="inline-flex items-center space-x-2 text-xs font-semibold text-slate-500 hover:text-orange-600 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Go to Seller Dashboard</span>
        </Link>
        <span className="text-xs font-bold text-slate-500">{shop?.name}</span>
      </div>

      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
        <div className="space-y-1.5">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-orange-50 text-orange-700 text-xs font-bold border border-orange-100">
            <CreditCard className="w-3.5 h-3.5" />
            <span>30-Day Shop Listing Activation</span>
          </div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight">
            Pay ₹{amount} via UPI
          </h2>
          <p className="text-xs sm:text-sm text-slate-500">
            30 दिन के लिए अपनी दुकान सक्रिय करें • Zero gateway fee. Direct UPI verification.
          </p>
        </div>

        {/* Status Banners */}
        {isActive && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex items-start space-x-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
            <div className="text-xs sm:text-sm text-emerald-800 space-y-1">
              <p className="font-bold">Your shop is currently Active!</p>
              <p>You can still submit a renewal payment below to extend your listing.</p>
            </div>
          </div>
        )}

        {isUnderReview && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start space-x-3">
            <Clock className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
            <div className="text-xs sm:text-sm text-amber-900 space-y-1">
              <p className="font-bold">UTR Submitted — Verification Pending</p>
              <p>
                UTR Reference: <strong className="font-mono">{subscription.utr_number}</strong> (₹{subscription.amount})
              </p>
              <p className="text-amber-700 text-xs">
                Admin typically verifies payments within 24 hours. Meanwhile, you can add your shop items on the dashboard!
              </p>
            </div>
          </div>
        )}

        {isRejected && (
          <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 flex items-start space-x-3">
            <XCircle className="w-5 h-5 text-rose-600 flex-shrink-0 mt-0.5" />
            <div className="text-xs sm:text-sm text-rose-900 space-y-1">
              <p className="font-bold">Previous Payment Rejected</p>
              <p className="text-xs">
                UTR <span className="font-mono">{subscription.utr_number}</span>:{' '}
                {subscription.rejection_reason || 'Transaction could not be verified.'}
              </p>
              <p className="text-xs font-semibold">Please pay and submit a valid UTR below.</p>
            </div>
          </div>
        )}

        {/* Step 1: UPI Box */}
        <div className="bg-orange-50/70 border border-orange-200 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-orange-700">
                Official HaatBazaar UPI ID
              </p>
              <p className="text-lg font-black font-mono text-slate-900 mt-0.5 select-all">{upiVpa}</p>
            </div>
            <button
              type="button"
              onClick={handleCopyUpi}
              className="inline-flex items-center space-x-1.5 px-3 py-2 bg-white hover:bg-orange-100 text-orange-700 text-xs font-bold rounded-xl border border-orange-200 shadow-sm transition active:scale-95"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied!' : 'Copy'}</span>
            </button>
          </div>

          <div className="flex items-center justify-between text-sm pt-2 border-t border-orange-200/70">
            <span className="text-slate-600 font-medium">Amount to Pay:</span>
            <span className="text-xl font-black text-slate-900">₹{amount}</span>
          </div>

          <a
            href={upiIntentUrl}
            className="w-full py-3.5 px-4 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-2xl shadow-sm transition active:scale-[0.99] flex items-center justify-center space-x-2 text-sm sm:text-base"
          >
            <Smartphone className="w-4 h-4 text-emerald-400" />
            <span>Open UPI App & Pay ₹{amount}</span>
          </a>
          <p className="text-[11px] text-slate-500 text-center">
            Works with Google Pay, PhonePe, Paytm, BHIM & all Indian bank UPI apps.
          </p>
        </div>

        {/* Step 2: Enter UTR */}
        <form onSubmit={handleSubmitUtr} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="utr-input" className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
              Step 2: Enter 12-Digit UPI UTR / Reference No.
            </label>
            <input
              id="utr-input"
              type="text"
              value={utr}
              onChange={(e) => setUtr(e.target.value.replace(/[^A-Za-z0-9]/g, '').toUpperCase())}
              placeholder="e.g. 432109876543"
              maxLength={22}
              required
              className="w-full px-4 py-3.5 bg-slate-50 focus:bg-white text-slate-900 rounded-2xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 text-base font-mono font-bold tracking-wider"
            />
            <p className="text-[11px] text-slate-500">
              Find the 12-digit UTR / UPI Ref ID in your payment app receipt after paying.
            </p>
          </div>

          {error && (
            <div className="bg-rose-50 border border-rose-200 text-rose-700 px-4 py-3 rounded-2xl text-xs flex items-start space-x-2">
              <AlertCircle className="w-4 h-4 text-rose-500 flex-shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {successMsg && (
            <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-2xl text-xs flex items-start space-x-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
              <span>{successMsg}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 px-4 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold rounded-2xl shadow-sm transition active:scale-[0.99] flex items-center justify-center space-x-2 text-base"
          >
            <span>{submitting ? 'Submitting UTR...' : 'Submit UTR for Verification'}</span>
            {!submitting && <ArrowRight className="w-4 h-4" />}
          </button>
        </form>

        {/* Go to Dashboard CTA */}
        <div className="pt-4 border-t border-slate-100 text-center">
          <button
            type="button"
            onClick={() => navigate('/seller/dashboard')}
            className="text-xs sm:text-sm font-bold text-orange-600 hover:text-orange-700 hover:underline"
          >
            Go to Dashboard & Add Your Items Now →
          </button>
        </div>
      </div>
    </div>
  );
}
