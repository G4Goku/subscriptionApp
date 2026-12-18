import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { homeFor, useAuth } from "../context/AuthContext";
import Logo from "./Logo";

/**
 * The header of every page outside the catalogue. `tone` is "dark" over imagery
 * (landing, sign in) and "light" on the white signup and account pages.
 */
const SiteHeader = ({ tone = "dark", showAuthAction = true }) => {
  const { user, isSubscribed, subscription, signOut } = useAuth();
  const navigate = useNavigate();

  const handleSignOut = () => {
    signOut();
    navigate("/");
  };

  return (
    <header className={`site-header site-header--${tone}`}>
      <Logo to={user ? homeFor({ isSubscribed, subscription }) : "/"} />
      {showAuthAction && (
        <nav className="site-header__actions" aria-label="Account">
          {user ? (
            <>
              {isSubscribed && (
                <Link className="link-quiet" to="/browse">
                  Browse
                </Link>
              )}
              <button type="button" className={tone === "dark" ? "btn btn--red btn--small" : "link-quiet"} onClick={handleSignOut}>
                Sign out
              </button>
            </>
          ) : (
            <Link className="btn btn--red btn--small" to="/login">
              Sign in
            </Link>
          )}
        </nav>
      )}
    </header>
  );
};

export default SiteHeader;
