import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import * as api from "../helper/api_helper";
import {
  AUTH_EXPIRED_EVENT,
  SUBSCRIPTION_REQUIRED_EVENT,
  clearAuthToken,
  getAuthToken,
  setAuthToken,
} from "../helper/api_method";

const AuthContext = createContext(null);

const NO_ACCESS = { isSubscribed: false, subscription: null };

/**
 * Where a signed-in user belongs: the catalogue when they have a plan, the
 * account page when an existing plan needs attention, plan selection otherwise.
 */
export const homeFor = ({ isSubscribed, subscription } = NO_ACCESS) => {
  if (isSubscribed) return "/browse";
  if (subscription && ["past_due", "unpaid"].includes(subscription.status)) return "/account";
  return "/signup";
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [access, setAccess] = useState(NO_ACCESS);
  // "loading" until the stored token (if any) has been checked with the server
  const [status, setStatus] = useState(getAuthToken() ? "loading" : "ready");

  const applyAccess = useCallback((data) => {
    setAccess({ isSubscribed: Boolean(data?.isSubscribed), subscription: data?.subscription ?? null });
  }, []);

  const loadMe = useCallback(async () => {
    const { data } = await api.getMe();
    setUser(data.user);
    applyAccess(data);
    return data;
  }, [applyAccess]);

  const signOut = useCallback(() => {
    clearAuthToken();
    setUser(null);
    setAccess(NO_ACCESS);
  }, []);

  useEffect(() => {
    if (!getAuthToken()) return;
    loadMe()
      .catch(() => signOut())
      .finally(() => setStatus("ready"));
  }, [loadMe, signOut]);

  useEffect(() => {
    const onExpired = () => signOut();
    const onSubscriptionRequired = () => setAccess((current) => ({ ...current, isSubscribed: false }));
    window.addEventListener(AUTH_EXPIRED_EVENT, onExpired);
    window.addEventListener(SUBSCRIPTION_REQUIRED_EVENT, onSubscriptionRequired);
    return () => {
      window.removeEventListener(AUTH_EXPIRED_EVENT, onExpired);
      window.removeEventListener(SUBSCRIPTION_REQUIRED_EVENT, onSubscriptionRequired);
    };
  }, [signOut]);

  const startSession = useCallback(
    async (token) => {
      setAuthToken(token);
      const data = await loadMe();
      return homeFor(data);
    },
    [loadMe]
  );

  /** Signs in and resolves with the path the user should land on. */
  const signIn = useCallback(
    async (credentials) => {
      const { data } = await api.login(credentials);
      return startSession(data.token);
    },
    [startSession]
  );

  const signUp = useCallback(
    async (details) => {
      const { data } = await api.register(details);
      return startSession(data.token);
    },
    [startSession]
  );

  /** Asks the server to resync with Stripe, for after checkout or the portal. */
  const refreshSubscription = useCallback(async () => {
    const { data } = await api.getSubscriptionStatus();
    applyAccess(data);
    return data;
  }, [applyAccess]);

  const value = useMemo(
    () => ({
      user,
      status,
      isSubscribed: access.isSubscribed,
      subscription: access.subscription,
      applyAccess,
      signIn,
      signUp,
      signOut,
      refreshSubscription,
    }),
    [user, status, access, applyAccess, signIn, signUp, signOut, refreshSubscription]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
};
