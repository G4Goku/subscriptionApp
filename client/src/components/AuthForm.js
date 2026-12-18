import React, { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { errorMessage } from "../helper/api_method";

const Field = ({ id, label, error, ...input }) => (
  <div className={`field${error ? " field--error" : ""}`}>
    <input id={id} className="field__input field__input--dark" placeholder=" " aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-error` : undefined} {...input} />
    <label htmlFor={id} className="field__label">
      {label}
    </label>
    {error && (
      <p id={`${id}-error`} className="field__error">
        {error}
      </p>
    )}
  </div>
);

const validate = ({ userName, email, password }, isLogin) => {
  const errors = {};
  if (!isLogin && (!userName || userName.trim().length < 2)) errors.userName = "Enter a name of at least 2 characters.";
  if (!/^\S+@\S+\.\S+$/.test(email)) errors.email = "Enter a valid email address.";
  if (isLogin && !password) errors.password = "Enter your password.";
  if (!isLogin && password.length < 6) errors.password = "Use at least 6 characters.";
  return errors;
};

/**
 * Sign in and sign up share one form. After either, the user lands where their
 * account belongs: the page they were sent away from, the catalogue, or plans.
 */
const AuthForm = ({ isLogin = false }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { signIn, signUp } = useAuth();
  const [values, setValues] = useState({ userName: "", email: location.state?.email ?? "", password: "" });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const update = (key) => (event) => setValues((current) => ({ ...current, [key]: event.target.value }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    const found = validate(values, isLogin);
    setErrors(found);
    setFormError("");
    if (Object.keys(found).length) return;

    setSubmitting(true);
    try {
      const destination = isLogin
        ? await signIn({ email: values.email, password: values.password })
        : await signUp(values);
      const from = location.state?.from?.pathname;
      // a deep link only makes sense when the account can open it
      const target = isLogin && from && destination === "/browse" ? `${from}${location.state.from.search ?? ""}` : destination;
      navigate(target, { replace: true });
    } catch (error) {
      setFormError(errorMessage(error));
      setSubmitting(false);
    }
  };

  return (
    <form className="auth-card" onSubmit={handleSubmit} noValidate>
      <h1>{isLogin ? "Sign in" : "Create your account"}</h1>
      {!isLogin && <p className="auth-card__lede">Step 1 of 3. Then pick a plan and pay with Stripe.</p>}

      {formError && (
        <div className="notice notice--error" role="alert">
          {formError}
        </div>
      )}

      {!isLogin && (
        <Field id="userName" label="Name" type="text" autoComplete="name" value={values.userName} onChange={update("userName")} error={errors.userName} />
      )}
      <Field id="email" label="Email address" type="email" autoComplete="email" value={values.email} onChange={update("email")} error={errors.email} />
      <Field
        id="password"
        label="Password"
        type="password"
        autoComplete={isLogin ? "current-password" : "new-password"}
        value={values.password}
        onChange={update("password")}
        error={errors.password}
      />

      <button type="submit" className="btn btn--red btn--block" disabled={submitting}>
        {submitting ? (isLogin ? "Signing in…" : "Creating account…") : isLogin ? "Sign in" : "Create account"}
      </button>

      <p className="auth-card__switch">
        {isLogin ? "New here?" : "Already have an account?"}{" "}
        <Link to={isLogin ? "/register" : "/login"} state={location.state}>
          {isLogin ? "Create an account" : "Sign in"}
        </Link>
      </p>
    </form>
  );
};

export default AuthForm;
