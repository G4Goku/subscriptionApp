import React from "react";
import SiteHeader from "../components/SiteHeader";
import Footer from "../components/Footer";
import "../styles/landing.css";

const BACKGROUND = "https://raw.githubusercontent.com/thatanjan/netflix-clone-yt/youtube/media//banner.jpg";

const AuthLayout = ({ children }) => (
  <div className="auth-page" style={{ backgroundImage: `url(${BACKGROUND})` }}>
    <div className="landing-hero__shade" />
    <SiteHeader tone="dark" showAuthAction={false} />
    <main className="auth-page__main">{children}</main>
    <Footer tone="dark" />
  </div>
);

export default AuthLayout;
