import React from "react";

const Spinner = ({ fullPage = false, label = "Loading" }) => (
  <div className={fullPage ? "spinner-page" : "spinner-inline"} role="status" aria-live="polite">
    <span className="spinner" aria-hidden="true" />
    <span className="visually-hidden">{label}</span>
  </div>
);

export default Spinner;
