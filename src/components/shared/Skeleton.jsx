import "./Skeleton.css";

/** A single shimmering placeholder block. */
export function Skeleton({ width, height, radius, className = "", style }) {
  return (
    <span
      className={`skeleton ${className}`}
      aria-hidden="true"
      style={{ width, height, borderRadius: radius, ...style }}
    />
  );
}

/** Placeholder lines that mimic a paragraph. */
export function SkeletonText({
  lines = 3,
  lastWidth = "62%",
  gap = 9,
  height = 11,
}) {
  return (
    <span className="skeleton-text" aria-hidden="true" style={{ gap }}>
      {Array.from({ length: lines }, (_, index) => (
        <Skeleton
          key={index}
          height={height}
          width={index === lines - 1 ? lastWidth : "100%"}
        />
      ))}
    </span>
  );
}

/** Matches the shape of a StoryCard while stories load. */
export function StoryCardSkeleton({ lines = 3 }) {
  return (
    <div
      className="story-card glass-panel story-card-skeleton"
      aria-hidden="true"
    >
      <div className="story-card-top">
        <div className="story-author">
          <Skeleton width={36} height={36} radius={12} />
          <span className="skeleton-stack">
            <Skeleton width={96} height={12} />
            <Skeleton width={48} height={9} />
          </span>
        </div>
        <Skeleton width={74} height={24} radius={999} />
      </div>
      <Skeleton className="skeleton-company" width="38%" height={16} />
      <SkeletonText lines={lines} />
      <div className="story-card-bottom">
        <Skeleton width={120} height={9} />
        <Skeleton width={56} height={9} />
      </div>
    </div>
  );
}

export function FeedSkeleton({ count = 3 }) {
  return (
    <div className="story-list" role="status" aria-label="Loading stories">
      {Array.from({ length: count }, (_, index) => (
        <StoryCardSkeleton key={index} lines={index % 2 ? 2 : 3} />
      ))}
      <span className="visually-hidden">Loading stories…</span>
    </div>
  );
}

export function ReplySkeleton() {
  return (
    <div className="reply-skeleton" role="status" aria-label="Loading replies">
      {[0, 1].map((index) => (
        <span className="reply-skeleton-item" key={index}>
          <Skeleton width={84} height={10} />
          <SkeletonText
            lines={index ? 1 : 2}
            height={9}
            gap={7}
            lastWidth="48%"
          />
        </span>
      ))}
    </div>
  );
}

/** Mirrors the join / composer panel on the home page while auth resolves. */
export function JoinPanelSkeleton() {
  return (
    <div
      className="join-skeleton"
      role="status"
      aria-label="Loading your account"
    >
      <Skeleton width={42} height={42} radius={14} />
      <Skeleton width={140} height={10} style={{ marginTop: 26 }} />
      <Skeleton width="78%" height={26} style={{ marginTop: 14 }} />
      <SkeletonText lines={3} />
      <Skeleton height={48} radius={12} style={{ marginTop: 26 }} />
      <Skeleton height={46} radius={12} style={{ marginTop: 10 }} />
    </div>
  );
}
