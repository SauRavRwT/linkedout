import { useMemo } from "react";
import { AnimatePresence, motion } from "motion/react";
import { StoryCard } from "./Card.jsx";
import { ArrowIcon } from "../shared/Icons.jsx";
import { FeedSkeleton, Skeleton } from "../shared/Skeleton.jsx";
import { Reveal } from "../shared/Reveal.jsx";
import "./Feed.css";

const filters = [
  { value: "all", label: "All stories" },
  { value: "quit", label: "I quit" },
  { value: "fired", label: "I was let go" },
];

export function Feed({
  posts,
  filter,
  setFilter,
  postsLoading,
  firebaseError,
  firebaseConfigured,
  username,
  firebaseApi,
  onWriteStory,
}) {
  const filteredPosts = useMemo(
    () =>
      filter === "all"
        ? posts
        : posts.filter((post) => post.outcome === filter),
    [filter, posts],
  );
  return (
    <section className="stories-section" id="stories">
      <Reveal className="section-heading">
        <div>
          <p className="eyebrow section-eyebrow">
            <span className="eyebrow-dot" /> OUT OF OFFICE, INTO THE OPEN
          </p>
          <h2>It wasn’t just you.</h2>
          <p className="section-subtitle">
            A little clarity from people who’ve been there.
          </p>
        </div>
        {postsLoading ? (
          <Skeleton width={124} height={34} radius={999} />
        ) : (
          <div className="story-count">
            <span className="count-spark">✳</span>
            {posts.length} {posts.length === 1 ? "story" : "stories"} shared
          </div>
        )}
      </Reveal>

      <div className="feed-layout">
        <div className="feed-column">
          <div className="feed-toolbar">
            <div
              className="filter-tabs"
              role="group"
              aria-label="Filter stories"
            >
              {filters.map((item) => (
                <button
                  className={
                    filter === item.value ? "filter-tab active" : "filter-tab"
                  }
                  key={item.value}
                  type="button"
                  onClick={() => setFilter(item.value)}
                  aria-pressed={filter === item.value}
                >
                  {filter === item.value && (
                    <motion.span
                      className="filter-pill"
                      layoutId="filter-pill"
                      transition={{
                        type: "spring",
                        stiffness: 500,
                        damping: 40,
                      }}
                    />
                  )}
                  <span className="filter-label">{item.label}</span>
                </button>
              ))}
            </div>
            <span className="feed-sort">
              LATEST FIRST <span aria-hidden="true">↘</span>
            </span>
          </div>

          {postsLoading ? (
            <FeedSkeleton />
          ) : filteredPosts.length ? (
            <motion.div className="story-list" layout>
              <AnimatePresence mode="popLayout" initial={false}>
                {filteredPosts.map((post) => (
                  <StoryCard
                    key={post.id}
                    post={post}
                    username={username}
                    firebaseApi={firebaseApi}
                  />
                ))}
              </AnimatePresence>
            </motion.div>
          ) : (
            <motion.div
              className="empty-feed glass-panel"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <span className="empty-icon" aria-hidden="true">
                ↗
              </span>
              <h3>
                {firebaseError
                  ? "Story feed unavailable."
                  : filter === "all"
                    ? "The first story is yours."
                    : "No stories in this corner yet."}
              </h3>
              <p>
                {!firebaseConfigured
                  ? "Connect a Firebase project to open the story feed. No placeholder stories here — only the real thing."
                  : firebaseError
                    ? "The story feed is temporarily unavailable. Check your Firebase configuration and connection, then try again."
                    : "This space is new. When someone is ready to share, their words will find a home here."}
              </p>
              {firebaseConfigured && !firebaseError && (
                <a
                  className="text-link"
                  href={username ? "#join" : "#/signup"}
                  onClick={(event) => {
                    if (!username) return;
                    event.preventDefault();
                    onWriteStory();
                  }}
                >
                  Tell your story <ArrowIcon />
                </a>
              )}
            </motion.div>
          )}
        </div>
      </div>
    </section>
  );
}
