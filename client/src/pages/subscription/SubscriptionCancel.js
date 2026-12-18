import React from "react";
import { Link } from "react-router-dom";
import { FiXCircle } from "react-icons/fi";
import SignupLayout from "../signup/SignupLayout";

const SubscriptionCancel = () => (
  <SignupLayout>
    <div className="result result--light">
      <FiXCircle className="result__icon result__icon--error" aria-hidden="true" />
      <h1>Checkout cancelled</h1>
      <p>You have not been charged. Pick a plan whenever you're ready.</p>
      <Link className="btn btn--red btn--large btn--wide" to="/signup/plans">
        Back to plans
      </Link>
    </div>
  </SignupLayout>
);

export default SubscriptionCancel;
