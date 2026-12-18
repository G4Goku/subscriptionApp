import React, { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FiAlertTriangle, FiChevronRight, FiCreditCard, FiDownload, FiExternalLink } from "react-icons/fi";
import { toast } from "react-toastify";
import { listInvoices, openBillingPortal } from "../../helper/api_helper";
import { errorMessage } from "../../helper/api_method";
import { useAuth } from "../../context/AuthContext";
import { formatDate, formatMoney, statusLabel } from "../../utils/format";
import Spinner from "../../components/Spinner";
import SignupLayout from "../signup/SignupLayout";
import "../../styles/account.css";

const LIVE_STATUSES = ["active", "trialing", "past_due", "unpaid"];

/** One sentence that says what happens next with this membership. */
const renewalLine = (subscription) => {
  if (!subscription) return null;
  const date = formatDate(subscription.currentPeriodEnd);
  if (subscription.status === "past_due" || subscription.status === "unpaid") {
    return "Your last payment failed. Update your payment method to keep watching.";
  }
  if (subscription.cancelAtPeriodEnd || subscription.cancelAt) {
    return `Your membership ends on ${formatDate(subscription.cancelAt || subscription.currentPeriodEnd)}. You can watch until then.`;
  }
  if (subscription.status === "trialing") return `Your free trial ends on ${formatDate(subscription.trialEnd || subscription.currentPeriodEnd)}.`;
  if (subscription.status === "active") return date ? `Your next payment is on ${date}.` : null;
  if (subscription.status === "canceled") return `Your membership ended${subscription.canceledAt ? ` on ${formatDate(subscription.canceledAt)}` : ""}.`;
  return null;
};

const PortalRow = ({ label, detail, onClick, busy, danger }) => (
  <li>
    <button type="button" className={`account-row${danger ? " account-row--danger" : ""}`} onClick={onClick} disabled={busy}>
      <span>
        <span className="account-row__label">{label}</span>
        {detail && <span className="account-row__detail">{detail}</span>}
      </span>
      {busy ? <Spinner label="Opening" /> : <FiChevronRight aria-hidden="true" />}
    </button>
  </li>
);

const Invoices = ({ invoices }) => {
  if (invoices === null) return <Spinner label="Loading billing history" />;
  if (!invoices.length) return <p className="account-muted">Your payments will appear here after your first charge.</p>;
  return (
    <div className="table-scroll">
      <table className="invoices">
        <thead>
          <tr>
            <th scope="col">Date</th>
            <th scope="col">Description</th>
            <th scope="col">Amount</th>
            <th scope="col">Status</th>
            <th scope="col">
              <span className="visually-hidden">Receipt</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {invoices.map((invoice) => (
            <tr key={invoice.id}>
              <td>{formatDate(invoice.createdAt)}</td>
              <td>{invoice.description || invoice.number}</td>
              <td>{formatMoney(invoice.amount, invoice.currency)}</td>
              <td>
                <span className={`pill pill--${invoice.status}`}>{invoice.status === "paid" ? "Paid" : statusLabel(invoice.status) || invoice.status}</span>
              </td>
              <td className="invoices__links">
                {invoice.hostedInvoiceUrl && (
                  <a href={invoice.hostedInvoiceUrl} target="_blank" rel="noreferrer" aria-label={`View invoice ${invoice.number}`}>
                    <FiExternalLink aria-hidden="true" />
                  </a>
                )}
                {invoice.invoicePdf && (
                  <a href={invoice.invoicePdf} target="_blank" rel="noreferrer" aria-label={`Download invoice ${invoice.number} as PDF`}>
                    <FiDownload aria-hidden="true" />
                  </a>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

const Account = () => {
  const navigate = useNavigate();
  const { user, isSubscribed, subscription, refreshSubscription, signOut } = useAuth();
  const [syncing, setSyncing] = useState(true);
  const [invoices, setInvoices] = useState(null);
  const [openingFlow, setOpeningFlow] = useState(null);

  // coming back from the billing portal lands here, so always resync with
  // Stripe: a plan change or cancellation shows up without waiting for webhooks
  const load = useCallback(async () => {
    setSyncing(true);
    await Promise.all([
      refreshSubscription().catch((error) => toast.error(errorMessage(error, "Your membership could not be refreshed."))),
      listInvoices()
        .then(({ data }) => setInvoices(data.invoices ?? []))
        .catch(() => setInvoices([])),
    ]);
    setSyncing(false);
  }, [refreshSubscription]);

  useEffect(() => {
    load();
  }, [load]);

  const openPortal = async (flow) => {
    setOpeningFlow(flow ?? "home");
    try {
      const { data } = await openBillingPortal(flow);
      window.location.assign(data.url);
    } catch (error) {
      toast.error(errorMessage(error, "The billing portal could not be opened."));
      setOpeningFlow(null);
    }
  };

  const handleSignOut = () => {
    signOut();
    navigate("/");
  };

  const hasLivePlan = subscription && LIVE_STATUSES.includes(subscription.status);
  const isEnding = Boolean(subscription?.cancelAtPeriodEnd || subscription?.cancelAt);
  const needsPayment = ["past_due", "unpaid"].includes(subscription?.status);
  const card = subscription?.paymentMethod;

  return (
    <SignupLayout wide>
      <div className="account">
        <div className="account__head">
          <h1>Account</h1>
          {user?.createdAt && <p className="account-muted">Member since {formatDate(user.createdAt)}</p>}
        </div>

        {needsPayment && (
          <div className="notice notice--warning" role="alert">
            <FiAlertTriangle aria-hidden="true" />
            <div>
              <strong>Your payment didn't go through.</strong> Update your card and Stripe will retry the charge.
            </div>
            <button type="button" className="btn btn--red btn--small" onClick={() => openPortal("payment_method")} disabled={Boolean(openingFlow)}>
              Update payment method
            </button>
          </div>
        )}

        <section className="account-section" aria-labelledby="membership-heading">
          <h2 id="membership-heading">Membership</h2>
          <div className="account-card">
            {syncing && !subscription ? (
              <Spinner label="Loading membership" />
            ) : subscription ? (
              <>
                <div className="membership">
                  <div>
                    <p className="membership__plan">
                      {subscription.planName ?? "Your plan"}
                      <span className={`pill pill--${subscription.status}${isEnding ? " pill--ending" : ""}`}>
                        {isEnding && subscription.status === "active" ? "Ending" : statusLabel(subscription.status)}
                      </span>
                    </p>
                    {subscription.amount != null && (
                      <p className="membership__price">
                        {formatMoney(subscription.amount, subscription.currency)} / {subscription.interval ?? "month"}
                      </p>
                    )}
                    <p className="account-muted">{renewalLine(subscription)}</p>
                  </div>
                  {isSubscribed && (
                    <Link className="btn btn--red btn--small" to="/browse">
                      Watch now
                    </Link>
                  )}
                </div>
                {card?.last4 && (
                  <p className="membership__card">
                    <FiCreditCard aria-hidden="true" />
                    <span className="membership__brand">{card.brand}</span> •••• {card.last4}
                    {card.expMonth && (
                      <span className="account-muted">
                        {" "}
                        expires {String(card.expMonth).padStart(2, "0")}/{String(card.expYear).slice(-2)}
                      </span>
                    )}
                  </p>
                )}
              </>
            ) : (
              <div className="membership">
                <div>
                  <p className="membership__plan">No plan yet</p>
                  <p className="account-muted">Choose a plan to start watching.</p>
                </div>
                <Link className="btn btn--red btn--small" to="/signup/plans">
                  Choose a plan
                </Link>
              </div>
            )}
          </div>

          {subscription && (
            <ul className="account-card account-rows">
              {hasLivePlan && !isEnding && (
                <PortalRow label="Change plan" detail="Upgrade or downgrade. Stripe prorates the difference." onClick={() => openPortal("change_plan")} busy={openingFlow === "change_plan"} />
              )}
              {hasLivePlan && (
                <PortalRow label="Update payment method" onClick={() => openPortal("payment_method")} busy={openingFlow === "payment_method"} />
              )}
              {hasLivePlan && isEnding && (
                <PortalRow label="Restart membership" detail="Keep your plan after the current period." onClick={() => openPortal()} busy={openingFlow === "home"} />
              )}
              {!hasLivePlan && (
                <PortalRow label="Start a new membership" detail="Pick a plan and pay with Stripe Checkout." onClick={() => navigate("/signup/plans")} />
              )}
              <PortalRow label="Open the billing portal" detail="Receipts, billing details and everything else." onClick={() => openPortal()} busy={openingFlow === "home" && !isEnding} />
              {hasLivePlan && !isEnding && (
                <PortalRow label="Cancel membership" detail="You keep watching until the end of the period you paid for." onClick={() => openPortal("cancel")} busy={openingFlow === "cancel"} danger />
              )}
            </ul>
          )}
        </section>

        <section className="account-section" aria-labelledby="billing-heading">
          <h2 id="billing-heading">Billing history</h2>
          <div className="account-card">
            <Invoices invoices={invoices} />
          </div>
        </section>

        <section className="account-section" aria-labelledby="profile-heading">
          <h2 id="profile-heading">Profile</h2>
          <div className="account-card">
            <dl className="profile">
              <div>
                <dt>Name</dt>
                <dd>{user?.userName}</dd>
              </div>
              <div>
                <dt>Email</dt>
                <dd>{user?.email}</dd>
              </div>
            </dl>
          </div>
          <button type="button" className="btn btn--outline" onClick={handleSignOut}>
            Sign out
          </button>
        </section>
      </div>
    </SignupLayout>
  );
};

export default Account;
