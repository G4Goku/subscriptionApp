import React, { useCallback, useEffect, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { FiCheckCircle } from "react-icons/fi";
import { toast } from "react-toastify";
import { listPrice, createSubscription } from "../../helper/api_helper";
import { errorMessage } from "../../helper/api_method";
import { useAuth } from "../../context/AuthContext";
import { formatMoney } from "../../utils/format";
import Spinner from "../../components/Spinner";
import SignupLayout from "./SignupLayout";

// used when a Stripe product carries no metadata of its own, so the cards still
// read as tiers from cheapest to most expensive
const FALLBACK_TIERS = [
  { video_quality: "Good", resolution: "720p", devices: "1", downloads: "1" },
  { video_quality: "Great", resolution: "1080p", devices: "2", downloads: "2" },
  { video_quality: "Best", resolution: "4K + HDR", devices: "4", downloads: "6" },
];

export const planDetails = (price, index) => {
  const fallback = FALLBACK_TIERS[Math.min(index, FALLBACK_TIERS.length - 1)];
  const metadata = { ...fallback, ...(price?.product?.metadata ?? {}) };
  return {
    name: price?.nickname || price?.product?.name || `Plan ${index + 1}`,
    price: formatMoney(price?.unit_amount, price?.currency),
    interval: price?.recurring?.interval ?? "month",
    quality: metadata.video_quality,
    resolution: metadata.resolution,
    devices: metadata.devices,
    downloads: metadata.downloads,
  };
};

const PlanCard = ({ price, index, selected, onSelect }) => {
  const plan = planDetails(price, index);
  const rows = [
    ["Monthly price", plan.price],
    ["Video and sound quality", plan.quality],
    ["Resolution", plan.resolution],
    ["Supported devices", "TV, computer, mobile phone, tablet"],
    ["Devices your household can watch on at the same time", plan.devices],
    ["Download devices", plan.downloads],
  ];
  return (
    <label className={`plan-card plan-card--tier-${Math.min(index, 2)}${selected ? " plan-card--selected" : ""}`}>
      <input type="radio" name="plan" value={price.id} checked={selected} onChange={() => onSelect(price.id)} className="visually-hidden" />
      <span className="plan-card__head">
        <span className="plan-card__name">{plan.name}</span>
        <span className="plan-card__resolution">{plan.resolution}</span>
        {selected && <FiCheckCircle className="plan-card__tick" aria-hidden="true" />}
      </span>
      <dl className="plan-card__rows">
        {rows.map(([label, value]) => (
          <div key={label} className="plan-card__row">
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </label>
  );
};

const Plans = () => {
  const navigate = useNavigate();
  const { isSubscribed } = useAuth();
  const [prices, setPrices] = useState([]);
  const [selectedPriceId, setSelectedPriceId] = useState(null);
  const [loadState, setLoadState] = useState("loading");
  const [loadError, setLoadError] = useState("");
  const [subscribing, setSubscribing] = useState(false);

  const fetchPrices = useCallback(async () => {
    setLoadState("loading");
    try {
      const { data } = await listPrice();
      const available = data?.prices ?? [];
      setPrices(available);
      // preselect the middle tier, the way most plan pickers do
      if (available.length) setSelectedPriceId(available[Math.min(1, available.length - 1)].id);
      setLoadState("ready");
    } catch (error) {
      setLoadError(errorMessage(error, "Plans could not be loaded."));
      setLoadState("failed");
    }
  }, []);

  useEffect(() => {
    fetchPrices();
  }, [fetchPrices]);

  const handleSubscribe = async () => {
    if (!selectedPriceId || subscribing) return;
    setSubscribing(true);
    try {
      const { data } = await createSubscription({ priceId: selectedPriceId });
      if (!data?.url) throw new Error("Checkout did not return a payment page.");
      // full page navigation: Stripe Checkout is hosted outside the app
      window.location.assign(data.url);
    } catch (error) {
      if (error?.response?.status === 409) {
        toast.info(errorMessage(error));
        navigate("/account");
        return;
      }
      toast.error(errorMessage(error, error.message));
      setSubscribing(false);
    }
  };

  if (isSubscribed) return <Navigate to="/account" replace />;

  return (
    <SignupLayout wide>
      <p className="signup-step__count">Step 2 of 3</p>
      <h1 className="signup-title">Choose the plan that's right for you</h1>

      {loadState === "loading" && <Spinner label="Loading plans" />}

      {loadState === "failed" && (
        <div className="notice notice--error" role="alert">
          <p>{loadError}</p>
          <button type="button" className="btn btn--outline btn--small" onClick={fetchPrices}>
            Try again
          </button>
        </div>
      )}

      {loadState === "ready" && (
        <>
          <fieldset className="plan-grid">
            <legend className="visually-hidden">Plans</legend>
            {prices.map((price, index) => (
              <PlanCard key={price.id} price={price} index={index} selected={price.id === selectedPriceId} onSelect={setSelectedPriceId} />
            ))}
          </fieldset>

          <p className="fine-print">
            HD (720p), Full HD (1080p), Ultra HD (4K) and HDR availability depends on your internet service and device.
            You'll be charged each month until you cancel. This demo runs in Stripe test mode: pay with card 4242 4242 4242 4242.
          </p>

          <div className="signup-actions">
            <button type="button" className="btn btn--red btn--large btn--wide" onClick={handleSubscribe} disabled={!selectedPriceId || subscribing}>
              {subscribing ? "Opening secure checkout…" : "Continue to payment"}
            </button>
          </div>
        </>
      )}
    </SignupLayout>
  );
};

export default Plans;
