import React, { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { FiCheckCircle, FiXCircle } from "react-icons/fi";
import { confirmSubscription } from "../../helper/api_helper";
import { errorMessage } from "../../helper/api_method";
import { useAuth } from "../../context/AuthContext";
import { formatDate, formatMoney } from "../../utils/format";
import Spinner from "../../components/Spinner";
import SignupLayout from "../signup/SignupLayout";

/**
 * Stripe Checkout returns here with ?session_id=… The server re-reads that
 * session from Stripe before unlocking anything, so editing the url cannot
 * grant access.
 */
const SubscriptionSuccess = () => {
  const [searchParams] = useSearchParams();
  const sessionId = searchParams.get("session_id");
  const { applyAccess } = useAuth();
  const [status, setStatus] = useState("confirming");
  const [message, setMessage] = useState("");
  const [plan, setPlan] = useState(null);
  // StrictMode runs effects twice in development; the server is idempotent
  // either way, this just avoids the duplicate request
  const requested = useRef(false);

  useEffect(() => {
    if (requested.current) return;
    requested.current = true;

    if (!sessionId) {
      setStatus("failed");
      setMessage("This page needs a checkout session. Start again from the plans page.");
      return;
    }
    confirmSubscription({ sessionId })
      .then(({ data }) => {
        setPlan(data.subscription ?? data.confirmed ?? null);
        applyAccess(data);
        setStatus("confirmed");
      })
      .catch((error) => {
        setMessage(errorMessage(error));
        setStatus("failed");
      });
  }, [sessionId, applyAccess]);

  return (
    <SignupLayout>
      <div className="result result--light" aria-live="polite">
        {status === "confirming" && (
          <>
            <Spinner label="Confirming your payment" />
            <h1>Confirming your payment</h1>
            <p>This only takes a moment.</p>
          </>
        )}

        {status === "confirmed" && (
          <>
            <FiCheckCircle className="result__icon result__icon--ok" aria-hidden="true" />
            <p className="signup-step__count">Step 3 of 3</p>
            <h1>You're all set</h1>
            {plan?.planName && (
              <p>
                Your <strong>{plan.planName}</strong> plan is active
                {plan.amount != null && ` at ${formatMoney(plan.amount, plan.currency)} a ${plan.interval ?? "month"}`}.
              </p>
            )}
            {plan?.currentPeriodEnd && <p>Your next payment is on {formatDate(plan.currentPeriodEnd)}. A receipt is on its way from Stripe.</p>}
            <Link className="btn btn--red btn--large btn--wide" to="/browse">
              Start watching
            </Link>
          </>
        )}

        {status === "failed" && (
          <>
            <FiXCircle className="result__icon result__icon--error" aria-hidden="true" />
            <h1>We couldn't confirm your membership</h1>
            <p>{message}</p>
            <p>If you were charged, your plan will appear on your account page within a minute.</p>
            <div className="result__actions">
              <Link className="btn btn--red" to="/account">
                Go to your account
              </Link>
              <Link className="btn btn--outline" to="/signup/plans">
                Back to plans
              </Link>
            </div>
          </>
        )}
      </div>
    </SignupLayout>
  );
};

export default SubscriptionSuccess;
