import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowIcon, Spinner } from "../shared/Icons.jsx";
import { easeOutExpo } from "../shared/motion.js";
import { FormMessage } from "./Account.jsx";
import "./Account.css";

export function ResetPasswordPage({
  initialEmail,
  onEmailChange,
  firebaseApi,
  configured,
}) {
  const [email, setEmail] = useState(initialEmail);
  const [loading, setLoading] = useState(false);
  const [sentTo, setSentTo] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    if (!firebaseApi || !email.trim()) return;
    setLoading(true);
    setError("");
    try {
      await firebaseApi.sendPasswordReset(email);
      setSentTo(email.trim());
    } catch (resetError) {
      // Don't reveal whether an account exists for this address.
      if (resetError?.code === "auth/user-not-found") {
        setSentTo(email.trim());
      } else {
        setError(firebaseApi.getAuthErrorMessage(resetError));
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="account-page single-account-page">
      <motion.div
        className="glass-panel account-card"
        initial={{ opacity: 0, y: 18, scale: 0.985 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.55, ease: easeOutExpo }}
      >
        <div className="panel-icon" aria-hidden="true">
          ⟲
        </div>
        <AnimatePresence mode="wait" initial={false}>
          {sentTo ? (
            <motion.div
              key="sent"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.3, ease: easeOutExpo }}
            >
              <p className="panel-kicker">CHECK YOUR INBOX</p>
              <h1>Reset link on its way.</h1>
              <p className="panel-description">
                If an account exists for <strong>{sentTo}</strong>, you’ll get
                an email with a link to choose a new password. It can take a
                minute — check your spam folder, too.
              </p>
              <div className="form-stack">
                <a className="primary-button" href="#/signin">
                  Back to sign in <ArrowIcon />
                </a>
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => setSentTo("")}
                >
                  Use a different email
                </button>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="form"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.3, ease: easeOutExpo }}
            >
              <p className="panel-kicker">FORGOT YOUR PASSWORD?</p>
              <h1>Let’s get you back in.</h1>
              <p className="panel-description">
                Enter the email you signed up with and we’ll send you a link to
                reset your password.
              </p>
              <form className="form-stack account-form" onSubmit={handleSubmit}>
                <div className="form-group">
                  <label htmlFor="reset-email">Email address</label>
                  <input
                    className="text-input"
                    id="reset-email"
                    name="email"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    autoCapitalize="none"
                    spellCheck={false}
                    placeholder="you@example.com"
                    value={email}
                    onChange={(event) => {
                      setEmail(event.target.value);
                      onEmailChange(event.target.value);
                    }}
                    required
                  />
                </div>
                <FormMessage>{error}</FormMessage>
                <button
                  className="primary-button"
                  type="submit"
                  disabled={
                    !configured || !firebaseApi || loading || !email.trim()
                  }
                >
                  {loading && <Spinner />}
                  {loading ? "Sending link…" : "Send reset link"}
                  {!loading && <ArrowIcon />}
                </button>
              </form>
              <p className="account-switch">
                Remembered it? <a href="#/signin">Back to sign in</a>
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </section>
  );
}
