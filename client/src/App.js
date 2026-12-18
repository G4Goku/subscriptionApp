import React from "react";
import { BrowserRouter as Router, Navigate, Route, Routes } from "react-router-dom";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

import { AuthProvider } from "./context/AuthContext";
import { PublicOnly, RequireAuth, RequireSubscription } from "./components/routing/Guards";

import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import PlanIntro from "./pages/signup/PlanIntro";
import Plans from "./pages/signup/Plans";
import SubscriptionSuccess from "./pages/subscription/SubscriptionSuccess";
import SubscriptionCancel from "./pages/subscription/SubscriptionCancel";
import Account from "./pages/account/Account";
import BrowseLayout from "./pages/netflix/BrowseLayout";
import Browse from "./pages/netflix/Browse";
import MyList from "./pages/netflix/MyList";
import Search from "./pages/netflix/Search";
import Watch from "./pages/netflix/Watch";
import NotFound from "./pages/NotFound";

export const AppRoutes = () => (
  <Routes>
    <Route path="/" element={<Home />} />

    <Route element={<PublicOnly />}>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
    </Route>

    {/* signed in, plan or not */}
    <Route element={<RequireAuth />}>
      <Route path="/signup" element={<PlanIntro />} />
      <Route path="/signup/plans" element={<Plans />} />
      <Route path="/subscription/success" element={<SubscriptionSuccess />} />
      <Route path="/subscription/cancel" element={<SubscriptionCancel />} />
      <Route path="/account" element={<Account />} />
    </Route>

    {/* members only */}
    <Route element={<RequireSubscription />}>
      <Route path="/watch/:mediaType/:id" element={<Watch />} />
      <Route element={<BrowseLayout />}>
        <Route path="/browse" element={<Browse category="home" />} />
        <Route path="/browse/tv" element={<Browse category="tv" />} />
        <Route path="/browse/movies" element={<Browse category="movies" />} />
        <Route path="/my-list" element={<MyList />} />
        <Route path="/search" element={<Search />} />
      </Route>
    </Route>

    {/* paths used by earlier versions of the app */}
    <Route path="/dashboard" element={<Navigate to="/browse" replace />} />
    <Route path="/choosePlan" element={<Navigate to="/signup" replace />} />
    <Route path="/planCard" element={<Navigate to="/signup/plans" replace />} />

    <Route path="*" element={<NotFound />} />
  </Routes>
);

function App() {
  return (
    <AuthProvider>
      <Router>
        <AppRoutes />
      </Router>
      <ToastContainer position="top-right" theme="dark" autoClose={3500} newestOnTop />
    </AuthProvider>
  );
}

export default App;
