import React from "react";

const LINKS = ["FAQ", "Help Centre", "Account", "Media Centre", "Ways to Watch", "Terms of Use", "Privacy", "Contact Us"];

/**
 * A portfolio project, so the footer says so instead of linking to pages that
 * do not exist.
 */
const Footer = ({ tone = "dark" }) => (
  <footer className={`site-footer site-footer--${tone}`}>
    <div className="site-footer__inner">
      <p>Questions? This is a demo app: payments run in Stripe test mode.</p>
      <ul className="site-footer__links" aria-label="Footer">
        {LINKS.map((label) => (
          <li key={label}>{label}</li>
        ))}
      </ul>
      <p className="site-footer__credit">
        Catalogue data and images from TMDB. Not affiliated with Netflix. Built to demonstrate Stripe Billing and React.
      </p>
    </div>
  </footer>
);

export default Footer;
