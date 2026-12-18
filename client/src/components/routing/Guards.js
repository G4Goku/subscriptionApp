import React from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { homeFor, useAuth } from "../../context/AuthContext";
import Spinner from "../Spinner";

const Checking = () => <Spinner fullPage label="Loading your account" />;

/** Signed-in users only; everyone else goes to sign in and comes back after. */
export const RequireAuth = () => {
  const { user, status } = useAuth();
  const location = useLocation();
  if (status === "loading") return <Checking />;
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;
  return <Outlet />;
};

/**
 * Members only. The API enforces the same rule on every catalogue request; this
 * guard keeps people without a plan from seeing an empty shell first.
 */
export const RequireSubscription = () => {
  const { user, status, isSubscribed, subscription } = useAuth();
  const location = useLocation();
  if (status === "loading") return <Checking />;
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;
  if (!isSubscribed) return <Navigate to={homeFor({ isSubscribed, subscription })} replace />;
  return <Outlet />;
};

/** Sign-in and sign-up pages: a signed-in user is sent where they belong. */
export const PublicOnly = () => {
  const { user, status, isSubscribed, subscription } = useAuth();
  if (status === "loading") return <Checking />;
  if (user) return <Navigate to={homeFor({ isSubscribed, subscription })} replace />;
  return <Outlet />;
};
