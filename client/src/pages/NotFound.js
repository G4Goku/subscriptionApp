import React from "react";
import { Link } from "react-router-dom";
import { homeFor, useAuth } from "../context/AuthContext";
import SiteHeader from "../components/SiteHeader";

const NotFound = () => {
  const { user, isSubscribed, subscription } = useAuth();
  return (
    <div className="plain-page plain-page--dark">
      <SiteHeader tone="dark" />
      <main className="result">
        <h1>This page doesn't exist</h1>
        <p>The link may be broken, or the page may have moved.</p>
        <Link className="btn btn--white" to={user ? homeFor({ isSubscribed, subscription }) : "/"}>
          Go to the home page
        </Link>
      </main>
    </div>
  );
};

export default NotFound;
