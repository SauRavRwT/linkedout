import { useEffect, useState } from "react";

const usernamePattern = /^[a-z0-9_]{3,20}$/;

/**
 * Debounced, best-effort username availability check.
 * Returns one of: "idle" | "invalid" | "checking" | "available" | "taken" | "unknown".
 */
export function useUsernameAvailability(value, firebaseApi, enabled = true) {
  const normalized = value.trim().toLowerCase();
  const valid = usernamePattern.test(normalized);
  const canCheck = enabled && valid && Boolean(firebaseApi);
  const [result, setResult] = useState({ username: "", available: null });

  useEffect(() => {
    if (!canCheck) return undefined;
    let active = true;
    const timer = window.setTimeout(() => {
      firebaseApi.checkUsernameAvailable(normalized).then((available) => {
        if (active) setResult({ username: normalized, available });
      });
    }, 450);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [canCheck, normalized, firebaseApi]);

  if (!normalized) return "idle";
  if (!valid) return "invalid";
  if (!canCheck) return "idle";
  if (result.username !== normalized) return "checking";
  if (result.available === null) return "unknown";
  return result.available ? "available" : "taken";
}

export const usernameStatusText = {
  idle: "3–20 letters, numbers, or underscores.",
  invalid: "Use 3–20 letters, numbers, or underscores — no spaces.",
  checking: "Checking availability…",
  available: "Nice — that handle is available.",
  taken: "That handle is already taken. Try another.",
  unknown: "We’ll confirm availability after you verify your email.",
};
