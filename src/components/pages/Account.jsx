import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowIcon, EyeIcon, GoogleIcon, Spinner } from "../shared/Icons.jsx";
import { getPasswordStrength, MIN_PASSWORD_LENGTH } from "../shared/helpers.js";
import {
  useUsernameAvailability,
  usernameStatusText,
} from "../shared/useUsernameAvailability.js";
import { easeOutExpo } from "../shared/motion.js";
import "./Account.css";

const tabs = [
  { value: "signin", label: "Sign in" },
  { value: "signup", label: "Create account" },
];

export function FormMessage({ tone = "error", children }) {
  return (
    <AnimatePresence initial={false}>
      {children && (
        <motion.p
          key="message"
          className={`form-message ${tone === "error" ? "account-error" : "account-status"}`}
          role={tone === "error" ? "alert" : "status"}
          initial={{ opacity: 0, height: 0, marginTop: 0 }}
          animate={{ opacity: 1, height: "auto", marginTop: 14 }}
          exit={{ opacity: 0, height: 0, marginTop: 0 }}
          transition={{ duration: 0.28, ease: easeOutExpo }}
        >
          <span>{children}</span>
        </motion.p>
      )}
    </AnimatePresence>
  );
}

export function PasswordField({
  id,
  value,
  onChange,
  autoComplete,
  placeholder,
  minLength,
  describedBy,
}) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="input-wrap password-input">
      <input
        id={id}
        name="password"
        type={visible ? "text" : "password"}
        autoComplete={autoComplete}
        minLength={minLength}
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-describedby={describedBy}
        required
      />
      <button
        type="button"
        className="password-toggle"
        onClick={() => setVisible((current) => !current)}
        aria-label={visible ? "Hide password" : "Show password"}
        aria-pressed={visible}
        aria-controls={id}
      >
        <EyeIcon open={!visible} />
      </button>
    </div>
  );
}

function StrengthMeter({ password }) {
  const { score, label } = getPasswordStrength(password);
  if (!password) {
    return (
      <p className="field-hint" id="password-hint">
        At least {MIN_PASSWORD_LENGTH} characters. Longer is stronger.
      </p>
    );
  }
  return (
    <div className="strength" id="password-hint" aria-live="polite">
      <div className={`strength-bars strength-${score}`} aria-hidden="true">
        {[1, 2, 3, 4].map((bar) => (
          <span key={bar} className={bar <= score ? "filled" : ""} />
        ))}
      </div>
      <span className="strength-label">
        {score === 0
          ? `${MIN_PASSWORD_LENGTH - password.length} more ${MIN_PASSWORD_LENGTH - password.length === 1 ? "character" : "characters"}`
          : `${label} password`}
      </span>
    </div>
  );
}

export function UsernameField({
  id,
  value,
  onChange,
  status,
  disabled,
  hintOverride,
}) {
  const tone =
    status === "available"
      ? "is-success"
      : status === "taken" || status === "invalid"
        ? "is-error"
        : "";
  return (
    <>
      <div className={`input-wrap handle-input account-handle-input ${tone}`}>
        <span aria-hidden="true">@</span>
        <input
          id={id}
          name="username"
          autoComplete="username"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          maxLength={20}
          minLength={3}
          pattern="[A-Za-z0-9_]{3,20}"
          placeholder="quietly_done"
          value={value}
          onChange={(event) => onChange(event.target.value.replace(/\s/g, ""))}
          aria-describedby={`${id}-hint`}
          aria-invalid={status === "taken" || status === "invalid"}
          disabled={disabled}
          required
        />
        {status === "checking" && <Spinner />}
        {status === "available" && (
          <span className="handle-check" aria-hidden="true">
            ✓
          </span>
        )}
      </div>
      <p className={`field-hint ${tone}`} id={`${id}-hint`} aria-live="polite">
        {hintOverride || usernameStatusText[status]}
      </p>
    </>
  );
}

export function AccountPage({
  mode,
  email,
  onEmailChange,
  password,
  onPasswordChange,
  username,
  onUsernameChange,
  remember,
  onRememberChange,
  configured,
  connectionError,
  ready,
  loading,
  googleLoading,
  error,
  onSubmit,
  onGoogleSignIn,
  firebaseApi,
}) {
  const isSignup = mode === "signup";
  const usernameStatus = useUsernameAvailability(
    username,
    firebaseApi,
    isSignup,
  );
  const busy = loading || googleLoading;
  const passwordOk = isSignup
    ? password.length >= MIN_PASSWORD_LENGTH
    : password.length > 0;
  const usernameOk =
    !isSignup || !["idle", "invalid", "taken"].includes(usernameStatus);
  const canSubmit =
    configured && ready && !busy && email.trim() && passwordOk && usernameOk;

  return (
    <section className="account-page">
      <motion.div
        className="glass-panel account-card"
        initial={{ opacity: 0, y: 18, scale: 0.985 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.55, ease: easeOutExpo }}
      >
        <nav className="auth-tabs" aria-label="Account">
          {tabs.map((tab) => (
            <a
              key={tab.value}
              href={`#/${tab.value}`}
              className={mode === tab.value ? "auth-tab active" : "auth-tab"}
              aria-current={mode === tab.value ? "page" : undefined}
            >
              {mode === tab.value && (
                <motion.span
                  className="auth-tab-pill"
                  layoutId="auth-tab-pill"
                  transition={{ type: "spring", stiffness: 480, damping: 38 }}
                />
              )}
              <span className="auth-tab-label">{tab.label}</span>
            </a>
          ))}
        </nav>

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={mode}
            initial={{ opacity: 0, x: isSignup ? 14 : -14 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: isSignup ? -14 : 14 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
          >
            <h1>
              {isSignup
                ? "Make room for your story."
                : "Good to have you back."}
            </h1>
            <p className="panel-description">
              {isSignup
                ? "Your email is only for account access and verification. Stories appear under your unique handle."
                : "Sign in to pick up where you left off. Your email is never shown with your stories."}
            </p>
          </motion.div>
        </AnimatePresence>

        {!configured && (
          <p className="account-error" role="status">
            Account access is unavailable until Firebase is configured.
          </p>
        )}
        <FormMessage>{connectionError}</FormMessage>

        <button
          type="button"
          className="google-button"
          onClick={onGoogleSignIn}
          disabled={!configured || !ready || busy}
        >
          {googleLoading ? <Spinner /> : <GoogleIcon />}
          {googleLoading
            ? "Opening Google…"
            : isSignup
              ? "Sign up with Google"
              : "Continue with Google"}
        </button>

        <div className="auth-divider" role="separator">
          <span>or with email</span>
        </div>

        <form
          className="form-stack account-form"
          onSubmit={onSubmit}
          noValidate
        >
          <AnimatePresence initial={false}>
            {isSignup && (
              <motion.div
                className="form-group"
                key="username"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.3, ease: easeOutExpo }}
              >
                <label htmlFor="account-username">Choose a public handle</label>
                <UsernameField
                  id="account-username"
                  value={username}
                  onChange={onUsernameChange}
                  status={usernameStatus}
                />
              </motion.div>
            )}
          </AnimatePresence>

          <div className="form-group">
            <label htmlFor="account-email">Email address</label>
            <input
              className="text-input"
              id="account-email"
              name="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="you@example.com"
              value={email}
              onChange={(event) => onEmailChange(event.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <div className="label-row">
              <label htmlFor="account-password">Password</label>
              {!isSignup && (
                <a className="label-link" href="#/reset">
                  Forgot password?
                </a>
              )}
            </div>
            <PasswordField
              id="account-password"
              value={password}
              onChange={onPasswordChange}
              autoComplete={isSignup ? "new-password" : "current-password"}
              minLength={isSignup ? MIN_PASSWORD_LENGTH : undefined}
              placeholder={
                isSignup
                  ? `At least ${MIN_PASSWORD_LENGTH} characters`
                  : "Your password"
              }
              describedBy={isSignup ? "password-hint" : undefined}
            />
            {isSignup && <StrengthMeter password={password} />}
          </div>

          <label className="remember-row">
            <input
              type="checkbox"
              checked={remember}
              onChange={(event) => onRememberChange(event.target.checked)}
            />
            <span className="checkbox-box" aria-hidden="true" />
            Keep me signed in on this device
          </label>

          <FormMessage>{error}</FormMessage>

          <motion.button
            className="primary-button"
            type="submit"
            disabled={!canSubmit}
            whileTap={canSubmit ? { scale: 0.98 } : undefined}
          >
            {loading && <Spinner />}
            {!ready && configured
              ? "Connecting…"
              : loading
                ? isSignup
                  ? "Creating your account…"
                  : "Signing you in…"
                : isSignup
                  ? "Create account"
                  : "Sign in"}
            {!loading && ready && <ArrowIcon />}
          </motion.button>
        </form>
        <p className="account-switch">
          {isSignup ? "Already have an account?" : "New to LinkedOut?"}{" "}
          <a href={isSignup ? "#/signin" : "#/signup"}>
            {isSignup ? "Sign in" : "Create an account"}
          </a>
        </p>
      </motion.div>

      <motion.div
        className="account-aside"
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, delay: 0.12, ease: easeOutExpo }}
      >
        <span className="eyebrow">
          <span className="eyebrow-dot" /> HONEST STORIES, PRIVATE BY DEFAULT
        </span>
        <h2>A handle is what the room sees. Your identity stays yours.</h2>
        <ul className="account-points">
          <li>
            <span aria-hidden="true">01</span> Your email is never shown with
            stories or replies.
          </li>
          <li>
            <span aria-hidden="true">02</span> Verified emails keep the room
            free of throwaway spam.
          </li>
          <li>
            <span aria-hidden="true">03</span> Your handle is unique and
            permanent — choose one you like.
          </li>
        </ul>
        <a className="text-link" href="#/about">
          Read our promise <ArrowIcon />
        </a>
      </motion.div>
    </section>
  );
}
