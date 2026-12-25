import { useEffect } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CheckIcon } from "./Icons.jsx";
import "./Toast.css";

const AUTO_DISMISS_MS = 5200;

export function Toast({ notice, onDismiss }) {
  // Success messages tidy themselves away; errors wait to be read.
  useEffect(() => {
    if (!notice || notice.type !== "success") return undefined;
    const timer = window.setTimeout(onDismiss, AUTO_DISMISS_MS);
    return () => window.clearTimeout(timer);
  }, [notice, onDismiss]);

  return (
    <div className="toast-region" aria-live="polite">
      <AnimatePresence>
        {notice && (
          <motion.div
            key={notice.text}
            className={`toast toast-${notice.type}`}
            role={notice.type === "error" ? "alert" : "status"}
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 420, damping: 32 }}
          >
            <span className="toast-icon" aria-hidden="true">
              {notice.type === "error" ? "!" : <CheckIcon />}
            </span>
            <p>{notice.text}</p>
            <button
              type="button"
              aria-label="Dismiss message"
              onClick={onDismiss}
            >
              ×
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
