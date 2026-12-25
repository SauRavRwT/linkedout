import { useEffect, useState } from "react";
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useScroll,
} from "motion/react";
import { BrandMark, ArrowIcon, MenuIcon, ThemeIcon } from "../shared/Icons.jsx";
import { Skeleton } from "../shared/Skeleton.jsx";
import { easeOutExpo } from "../shared/motion.js";
import "./Header.css";

export function Header({
  route,
  authUser,
  authLoading,
  username,
  profileLoading,
  signOutLoading,
  handleLogout,
  theme,
  toggleTheme,
  onStoriesClick,
}) {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const { scrollY } = useScroll();

  useMotionValueEvent(scrollY, "change", (latest) => {
    setScrolled(latest > 12);
  });

  // Close the mobile menu whenever the page changes or Escape is pressed.
  useEffect(() => {
    if (!menuOpen) return undefined;
    function close() {
      setMenuOpen(false);
    }
    function onKey(event) {
      if (event.key === "Escape") close();
    }
    window.addEventListener("hashchange", close);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("hashchange", close);
      window.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  function handleStories(event) {
    event.preventDefault();
    setMenuOpen(false);
    onStoriesClick();
  }

  const navLinks = (
    <>
      <a href="#/home" aria-current={route === "home" ? "page" : undefined}>
        Home
      </a>
      <a href="#stories" onClick={handleStories}>
        Stories
      </a>
      <a href="#/about" aria-current={route === "about" ? "page" : undefined}>
        About
      </a>
    </>
  );

  const showAccountSkeleton = authLoading || (authUser && profileLoading);

  const accountActions = showAccountSkeleton ? (
    <Skeleton
      className="header-skeleton"
      width={128}
      height={36}
      radius={999}
    />
  ) : authUser ? (
    <>
      {username ? (
        <span className="handle-pill">
          <span className="online-dot" /> @{username}
        </span>
      ) : (
        <a
          className="handle-pill handle-pill-cta"
          href={authUser.emailVerified ? "#/profile" : "#/verify"}
        >
          {authUser.emailVerified ? "Pick a handle" : "Verify email"}
        </a>
      )}
      <motion.button
        className="nav-logout"
        type="button"
        onClick={() => {
          setMenuOpen(false);
          handleLogout();
        }}
        disabled={signOutLoading}
        whileTap={{ scale: 0.97 }}
      >
        {signOutLoading ? "Signing out…" : "Log out"}
      </motion.button>
    </>
  ) : (
    <>
      <a
        className="nav-cta"
        href="#/signin"
        aria-current={route === "signin" ? "page" : undefined}
      >
        Sign in
      </a>
      <motion.a
        className="nav-signup"
        href="#/signup"
        whileHover={{ y: -1 }}
        whileTap={{ scale: 0.97 }}
        transition={{ duration: 0.16, ease: "easeOut" }}
      >
        Sign up <ArrowIcon />
      </motion.a>
    </>
  );

  return (
    <header className={`topbar ${scrolled ? "is-scrolled" : ""}`}>
      <div className="topbar-inner">
        <a className="brand" href="#/home" aria-label="LinkedOut home">
          <BrandMark />
          <span>
            linked<span className="brand-light">out</span>
          </span>
        </a>
        <nav className="top-nav" aria-label="Main navigation">
          {navLinks}
        </nav>
        <div className="topbar-end">
          <div className="topbar-account">{accountActions}</div>
          <motion.button
            className="theme-toggle"
            type="button"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === "light" ? "dark" : "light"} theme`}
            title={`Switch to ${theme === "light" ? "dark" : "light"} theme`}
            whileTap={{ scale: 0.9 }}
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={theme}
                className="theme-icon"
                initial={{ rotate: -90, opacity: 0, scale: 0.6 }}
                animate={{ rotate: 0, opacity: 1, scale: 1 }}
                exit={{ rotate: 90, opacity: 0, scale: 0.6 }}
                transition={{ duration: 0.22, ease: "easeOut" }}
              >
                <ThemeIcon theme={theme} />
              </motion.span>
            </AnimatePresence>
          </motion.button>
          <button
            className="menu-toggle"
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
          >
            <MenuIcon open={menuOpen} />
          </button>
        </div>
      </div>

      <AnimatePresence>
        {menuOpen && (
          <>
            <motion.div
              className="menu-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMenuOpen(false)}
            />
            <motion.div
              id="mobile-menu"
              className="mobile-menu glass-panel"
              initial={{ opacity: 0, y: -12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.98 }}
              transition={{ duration: 0.28, ease: easeOutExpo }}
            >
              <nav className="mobile-nav" aria-label="Mobile navigation">
                {navLinks}
              </nav>
              <div className="mobile-account">{accountActions}</div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </header>
  );
}
