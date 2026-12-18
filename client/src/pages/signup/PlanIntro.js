import React from "react";
import { Link, Navigate } from "react-router-dom";
import { FiCheck } from "react-icons/fi";
import { useAuth } from "../../context/AuthContext";
import SignupLayout from "./SignupLayout";

const POINTS = ["No commitments, cancel anytime.", "Everything in the catalogue for one monthly price.", "No ads and no extra fees. Ever."];

const PlanIntro = () => {
  const { isSubscribed } = useAuth();
  if (isSubscribed) return <Navigate to="/account" replace />;

  return (
    <SignupLayout>
      <div className="signup-step">
        <FiCheck className="signup-step__mark" aria-hidden="true" />
        <p className="signup-step__count">Step 2 of 3</p>
        <h1>Choose your plan.</h1>
        <ul className="checklist">
          {POINTS.map((point) => (
            <li key={point}>
              <FiCheck aria-hidden="true" />
              {point}
            </li>
          ))}
        </ul>
        <Link className="btn btn--red btn--block btn--large" to="/signup/plans">
          See the plans
        </Link>
      </div>
    </SignupLayout>
  );
};

export default PlanIntro;
