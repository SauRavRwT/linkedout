import { motion } from "motion/react";
import { ArrowIcon, Spinner } from "../shared/Icons.jsx";
import { Skeleton, SkeletonText } from "../shared/Skeleton.jsx";
import { useUsernameAvailability } from "../shared/useUsernameAvailability.js";
import { easeOutExpo } from "../shared/motion.js";
import { FormMessage, UsernameField } from "./Account.jsx";
import "./Account.css";

export function ProfilePage({
  firebaseError,
  authUser,
  authLoading,
  username,
  usernameInput,
  setUsernameInput,
  authError,
  usernameLoading,
  handleUsernameSubmit,
  firebaseApi,
}) {
  const verified = Boolean(authUser?.emailVerified);
  const status = useUsernameAvailability(
    usernameInput,
    firebaseApi,
    verified && !username,
  );
  const canSubmit =
    verified &&
    !usernameLoading &&
    !["idle", "invalid", "taken"].includes(status);

  return (
    <section className="account-page single-account-page">
      <motion.div
        className="glass-panel account-card"
        initial={{ opacity: 0, y: 18, scale: 0.985 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.55, ease: easeOutExpo }}
      >
        {authLoading ? (
          <div role="status" aria-label="Loading your profile">
            <Skeleton width={42} height={42} radius={14} />
            <Skeleton width={120} height={10} style={{ marginTop: 26 }} />
            <Skeleton width="76%" height={28} style={{ marginTop: 14 }} />
            <SkeletonText lines={2} />
            <Skeleton height={48} radius={12} style={{ marginTop: 26 }} />
          </div>
        ) : username ? (
          <>
            <div className="panel-icon" aria-hidden="true">
              @
            </div>
            <p className="panel-kicker">ALL SET</p>
            <h1>You’re @{username}.</h1>
            <p className="panel-description">
              Handles are permanent, so this is the name beside everything you
              share. Your email stays private.
            </p>
            <div className="form-stack">
              <a className="primary-button" href="#/home">
                Share a story <ArrowIcon />
              </a>
            </div>
          </>
        ) : (
          <>
            <div className="panel-icon" aria-hidden="true">
              @
            </div>
            <p className="panel-kicker">MAKE IT YOURS</p>
            <h1>Choose your unique handle.</h1>
            <p className="panel-description">
              This is the name people will see beside your stories. Your email
              stays private.
            </p>
            <FormMessage>{firebaseError}</FormMessage>
            <form
              className="form-stack account-form"
              onSubmit={handleUsernameSubmit}
              noValidate
            >
              <div className="form-group">
                <label htmlFor="profile-username">Username</label>
                <UsernameField
                  id="profile-username"
                  value={usernameInput}
                  onChange={setUsernameInput}
                  status={status}
                  disabled={!verified || usernameLoading}
                  hintOverride={
                    status === "idle" || status === "unknown"
                      ? "3–20 letters, numbers, or underscores. Handles are unique and can’t be changed."
                      : ""
                  }
                />
              </div>
              <FormMessage>{authError}</FormMessage>
              {!authUser ? (
                <a className="primary-button" href="#/signin">
                  Sign in first <ArrowIcon />
                </a>
              ) : !verified ? (
                <a className="primary-button" href="#/verify">
                  Verify your email first <ArrowIcon />
                </a>
              ) : (
                <button
                  className="primary-button"
                  type="submit"
                  disabled={!canSubmit}
                >
                  {usernameLoading && <Spinner />}
                  {usernameLoading ? "Claiming your handle…" : "Claim handle"}
                  {!usernameLoading && <ArrowIcon />}
                </button>
              )}
            </form>
          </>
        )}
      </motion.div>
    </section>
  );
}
