export function formatDate(timestamp) {
  if (!timestamp?.toDate) return "Just now";
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
  }).format(timestamp.toDate());
}

export function buildReplyTree(replies) {
  const repliesById = new Map(
    replies.map((reply) => [reply.id, { ...reply, children: [] }]),
  );
  const roots = [];

  for (const reply of repliesById.values()) {
    const parent = repliesById.get(reply.parentId);
    if (parent) {
      parent.children.push(reply);
    } else {
      roots.push(reply);
    }
  }

  return roots;
}

const strengthLabels = ["Too short", "Weak", "Fair", "Good", "Strong"];

/** A simple 0–4 password strength score for the sign-up meter. */
export function getPasswordStrength(password) {
  if (!password) return { score: 0, label: "" };
  let score = 0;
  if (password.length >= 8) score += 1;
  if (password.length >= 12) score += 1;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;
  score = password.length < 8 ? 0 : Math.min(4, Math.max(1, score));
  return { score, label: strengthLabels[score] };
}

export const MIN_PASSWORD_LENGTH = 8;
