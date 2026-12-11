// src/context/SellerAuthContext.jsx
import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api } from '../lib/api';
import { ADMIN_UPI_VPA, SUBSCRIPTION_AMOUNT } from '../lib/constants';

const TOKEN_KEY = 'haatbazaar_seller_token';
const SHOP_CACHE_KEY = 'haatbazaar_seller_shop';

const SellerAuthContext = createContext(null);

export function SellerAuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY) || null);
  const [shop, setShop] = useState(() => {
    try {
      const cached = localStorage.getItem(SHOP_CACHE_KEY);
      return cached ? JSON.parse(cached) : null;
    } catch {
      return null;
    }
  });
  const [subscription, setSubscription] = useState(null);
  const [paymentConfig, setPaymentConfig] = useState({
    upi_vpa: ADMIN_UPI_VPA,
    amount: SUBSCRIPTION_AMOUNT,
  });
  const [loading, setLoading] = useState(Boolean(localStorage.getItem(TOKEN_KEY)));

  const persistSession = useCallback((nextToken, nextShop, nextSub, nextPayConfig) => {
    if (nextToken) {
      localStorage.setItem(TOKEN_KEY, nextToken);
      setToken(nextToken);
    }
    if (nextShop) {
      localStorage.setItem(SHOP_CACHE_KEY, JSON.stringify(nextShop));
      setShop(nextShop);
    }
    if (nextSub !== undefined) {
      setSubscription(nextSub);
    }
    if (nextPayConfig) {
      setPaymentConfig(nextPayConfig);
    }
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(SHOP_CACHE_KEY);
    setToken(null);
    setShop(null);
    setSubscription(null);
  }, []);

  const refreshProfile = useCallback(async () => {
    const activeToken = localStorage.getItem(TOKEN_KEY);
    if (!activeToken) {
      setLoading(false);
      return null;
    }

    try {
      const data = await api.get('/sellers/me');
      if (data && data.shop) {
        persistSession(activeToken, data.shop, data.subscription || null, data.payment_config);
        return data;
      }
      return null;
    } catch (err) {
      if (err.status === 401 || err.status === 404) {
        logout();
      }
      throw err;
    } finally {
      setLoading(false);
    }
  }, [logout, persistSession]);

  // Hydrate seller session on initial load if token exists
  useEffect(() => {
    if (token) {
      refreshProfile().catch(() => {
        // Error handled inside refreshProfile
      });
    } else {
      setLoading(false);
    }
  }, [token, refreshProfile]);

  const login = useCallback(
    async (phone, pin) => {
      const data = await api.post('/sellers/login', { phone, pin });
      persistSession(data.token, data.shop, data.subscription || null, data.payment_config);
      setLoading(false);
      return data;
    },
    [persistSession]
  );

  const register = useCallback(
    async (payload) => {
      const data = await api.post('/sellers/register', payload);
      persistSession(data.token, data.shop, null, data.payment_config);
      setLoading(false);
      return data;
    },
    [persistSession]
  );

  const updateLocalShop = useCallback((nextShop) => {
    if (!nextShop) return;
    localStorage.setItem(SHOP_CACHE_KEY, JSON.stringify(nextShop));
    setShop(nextShop);
  }, []);

  const value = {
    token,
    shop,
    subscription,
    setSubscription,
    paymentConfig,
    loading,
    isAuthenticated: Boolean(token && shop),
    login,
    register,
    logout,
    refreshProfile,
    updateLocalShop,
  };

  return <SellerAuthContext.Provider value={value}>{children}</SellerAuthContext.Provider>;
}

export function useSellerAuth() {
  const ctx = useContext(SellerAuthContext);
  if (!ctx) {
    throw new Error('useSellerAuth must be used inside a SellerAuthProvider');
  }
  return ctx;
}
