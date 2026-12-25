import { motion } from "motion/react";
import { ArrowIcon, Spinner } from "../shared/Icons.jsx";
import { Skeleton, SkeletonText } from "../shared/Skeleton.jsx";
import { easeOutExpo } from "../shared/motion.js";
import { FormMessage } from "./Account.jsx";
import "./Account.css";

export function VerificationPage({
  authUser,
  authLoading,
  authStatus,
  authError,
  firebaseError,
  accountLoading,
  resendCooldown,
  handleVerificationCheck,
  handleResendVerification,
  onUseDifferentAccount,
}) {
  return (
    <section className="account-page single-account-page">
      <motion.div
        className="glass-panel account-card"
        initial={{ opacity: 0, y: 18, scale: 0.985 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.55, ease: easeOutExpo }}
      >
        {authLoading ? (
          <div role="status" aria-label="Loading your account">
            <Skeleton width={42} height={42} radius={14} />
            <Skeleton width={120} height={10} style={{ marginTop: 26 }} />
            <Skeleton width="70%" height={28} style={{ marginTop: 14 }} />
            <SkeletonText lines={2} />
            <Skeleton height={48} radius={12} style={{ marginTop: 26 }} />
          </div>
        ) : (
          <>
            <motion.div
              className="panel-icon mail-icon"
              aria-hidden="true"
              animate={authUser ? { y: [0, -4, 0] } : undefined}
              transition={{
                duration: 2.4,
                repeat: Infinity,
                ease: "easeInOut",
              }}
            >
              ✉
            </motion.div>
            <p className="panel-kicker">ONE QUICK CHECK</p>
            <h1>Verify your email.</h1>
            <p className="panel-description">
              {authUser ? (
                <>
                  Open the link we sent to <strong>{authUser.email}</strong>.
                  Your email stays private and won’t appear with your stories.
                </>
              ) : (
                "Sign in with the email you registered to continue verifying your account."
              )}
            </p>

            {authUser && (
              <p className="verify-waiting" role="status">
                <span className="pulse-dot" aria-hidden="true" />
                Waiting for you to click the link — this page continues on its
                own.
              </p>
            )}

            <FormMessage tone="status">{authStatus}</FormMessage>
            <FormMessage>{authError}</FormMessage>
            <FormMessage>{firebaseError}</FormMessage>

            {authUser ? (
              <div className="form-stack">
                <button
                  className="primary-button"
                  type="button"
                  onClick={handleVerificationCheck}
                  disabled={accountLoading}
                >
                  {accountLoading && <Spinner />}
                  {accountLoading
                    ? "Checking verification…"
                    : "I’ve verified my email"}
                  {!accountLoading && <ArrowIcon />}
                </button>
                <button
                  className="secondary-button"
                  type="button"
                  onClick={handleResendVerification}
                  disabled={accountLoading || resendCooldown > 0}
                >
                  {resendCooldown > 0
                    ? `Resend available in ${resendCooldown}s`
                    : "Resend verification email"}
                </button>
                <p className="account-switch">
                  Wrong email?{" "}
                  <button
                    type="button"
                    className="inline-link"
                    onClick={onUseDifferentAccount}
                  >
                    Use a different account
                  </button>
                </p>
              </div>
            ) : (
              <div className="form-stack">
                <a className="primary-button" href="#/signin">
                  Go to sign in <ArrowIcon />
                </a>
              </div>
            )}
          </>
        )}
      </motion.div>
    </section>
  );
}
