import React, { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { FiChevronRight, FiPlus } from "react-icons/fi";
import { homeFor, useAuth } from "../context/AuthContext";
import SiteHeader from "../components/SiteHeader";
import Footer from "../components/Footer";
import "../styles/landing.css";

const HERO_IMAGE = "https://raw.githubusercontent.com/thatanjan/netflix-clone-yt/youtube/media//banner.jpg";

// a real sequence, so the steps are numbered
const STEPS = [
  { title: "Create your account", body: "An email and a password. A Stripe customer is created for you behind the scenes." },
  { title: "Pick a plan", body: "Basic, Standard or Premium, priced live from Stripe. Change it whenever you like." },
  { title: "Pay with Stripe Checkout", body: "A hosted, PCI-compliant payment page. Your card never touches this app's server." },
  { title: "Start watching", body: "The catalogue unlocks the moment Stripe confirms the payment." },
];

const FAQ = [
  {
    q: "Is this the real Netflix?",
    a: "No. It is a portfolio project that recreates the subscription flow of a streaming service with React, Express, MongoDB and Stripe Billing. Titles and artwork come from TMDB and play their trailers.",
  },
  {
    q: "Do I need a real card?",
    a: "No. Payments run in Stripe test mode. Use the card number 4242 4242 4242 4242 with any future expiry date and any CVC. To see a declined renewal, use 4000 0000 0000 0341.",
  },
  {
    q: "How do I change or cancel my plan?",
    a: "Open Account and choose Change plan or Cancel membership. Both open the Stripe customer portal at the right screen. A cancellation takes effect at the end of the period you already paid for.",
  },
  {
    q: "What happens if a payment fails?",
    a: "Stripe marks the membership as past due and notifies this app with a webhook. Watching pauses, and the account page asks you to update your payment method.",
  },
];

const Faq = () => {
  const [open, setOpen] = useState(null);
  return (
    <section className="landing-section" aria-labelledby="faq-heading">
      <h2 id="faq-heading" className="landing-section__title">
        Frequently asked questions
      </h2>
      <ul className="faq">
        {FAQ.map((item, index) => {
          const isOpen = open === index;
          return (
            <li key={item.q} className={`faq__item${isOpen ? " faq__item--open" : ""}`}>
              <button
                type="button"
                className="faq__question"
                aria-expanded={isOpen}
                aria-controls={`faq-answer-${index}`}
                onClick={() => setOpen(isOpen ? null : index)}
              >
                {item.q}
                <FiPlus aria-hidden="true" className="faq__icon" />
              </button>
              <div id={`faq-answer-${index}`} className="faq__answer" hidden={!isOpen}>
                {item.a}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
};

const EmailCapture = ({ id }) => {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const submit = (event) => {
    event.preventDefault();
    navigate("/register", { state: { email } });
  };
  return (
    <form className="email-capture" onSubmit={submit}>
      <p className="email-capture__prompt">Ready to watch? Enter your email to create your membership.</p>
      <div className="email-capture__row">
        <label className="visually-hidden" htmlFor={id}>
          Email address
        </label>
        <input
          id={id}
          className="field__input field__input--dark"
          type="email"
          autoComplete="email"
          placeholder="Email address"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />
        <button type="submit" className="btn btn--red btn--large">
          Get started <FiChevronRight aria-hidden="true" />
        </button>
      </div>
    </form>
  );
};

const Home = () => {
  const { user, status, isSubscribed, subscription } = useAuth();

  if (status === "ready" && isSubscribed) return <Navigate to="/browse" replace />;

  return (
    <div className="landing">
      <section className="landing-hero" style={{ backgroundImage: `url(${HERO_IMAGE})` }}>
        <div className="landing-hero__shade" />
        <SiteHeader tone="dark" />
        <div className="landing-hero__content">
          <h1>Unlimited movies, TV shows and more</h1>
          <p className="landing-hero__lede">Plans from $7.99. Cancel anytime.</p>
          {user ? (
            <div className="landing-hero__resume">
              <p className="email-capture__prompt">Welcome back, {user.userName}. Pick a plan to start watching.</p>
              <Link className="btn btn--red btn--large" to={homeFor({ isSubscribed, subscription })}>
                Finish signing up <FiChevronRight aria-hidden="true" />
              </Link>
            </div>
          ) : (
            <EmailCapture id="hero-email" />
          )}
        </div>
      </section>

      <section className="landing-section" aria-labelledby="steps-heading">
        <h2 id="steps-heading" className="landing-section__title">
          From sign-up to sofa in four steps
        </h2>
        <ol className="steps">
          {STEPS.map((step) => (
            <li key={step.title} className="steps__item">
              <h3>{step.title}</h3>
              <p>{step.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <Faq />

      {!user && (
        <section className="landing-section landing-section--cta">
          <EmailCapture id="footer-email" />
        </section>
      )}

      <Footer tone="dark" />
    </div>
  );
};

export default Home;
