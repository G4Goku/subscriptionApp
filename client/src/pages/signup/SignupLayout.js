import React from "react";
import SiteHeader from "../../components/SiteHeader";
import Footer from "../../components/Footer";
import "../../styles/signup.css";

/** The white, focused frame of the sign-up and billing pages. */
const SignupLayout = ({ children, wide = false }) => (
  <div className="plain-page plain-page--light">
    <SiteHeader tone="light" />
    <main className={`signup-main${wide ? " signup-main--wide" : ""}`}>{children}</main>
    <Footer tone="light" />
  </div>
);

export default SignupLayout;
