import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { AccountPage } from "./components/pages/Account.jsx";
import { AboutPage } from "./components/pages/About.jsx";
import { ResetPasswordPage } from "./components/pages/ResetPassword.jsx";
import { firebaseConfigured } from "./lib/firebase-config.js";
import { useScrollTo } from "./lib/use-scroll-to.js";
import { Header } from "./components/layout/Header.jsx";
import { Footer } from "./components/layout/Footer.jsx";
import { Home } from "./components/home/Home.jsx";
import { Feed } from "./components/stories/Feed.jsx";
import { VerificationPage } from "./components/pages/Verification.jsx";
import { ProfilePage } from "./components/pages/Profile.jsx";
import { Toast } from "./components/shared/Toast.jsx";
import { easeOutExpo } from "./components/shared/motion.js";
import "./App.css";

const routes = ["about", "signin", "signup", "reset", "verify", "profile"];
const authRoutes = ["signin", "signup", "reset"];
const RESEND_COOLDOWN_SECONDS = 60;
const VERIFICATION_POLL_MS = 4000;

function getCurrentRoute() {
  const route = window.location.hash.replace(/^#\/?/, "").split("?")[0];
  return routes.includes(route) ? route : "home";
}

function pendingUsernameKey(uid) {
  return `linkedout-pending-username-${uid}`;
}

/**
 * Firebase mutates the same User object on reload(), which React (and the
 * React Compiler's memoization) can't see. Keep an immutable snapshot of the
 * fields the UI reads, plus the live object for SDK calls.
 */
function toAuthState(user) {
  return user
    ? {
        uid: user.uid,
        email: user.email,
        emailVerified: user.emailVerified,
        providerId: user.providerData[0]?.providerId ?? "password",
        user,
      }
    : null;
}

function App() {
  const scrollTo = useScrollTo();
  const [theme, setTheme] = useState(() => {
    const savedTheme = window.localStorage.getItem("linkedout-theme");
    if (savedTheme === "light" || savedTheme === "dark") return savedTheme;
    return window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  });
  const [authUser, setAuthUser] = useState(null);
  const [firebaseApi, setFirebaseApi] = useState(null);
  const [authLoading, setAuthLoading] = useState(firebaseConfigured);
  const [accountLoading, setAccountLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [signOutLoading, setSignOutLoading] = useState(false);
  const [username, setUsername] = useState("");
  const [profileUid, setProfileUid] = useState(null);
  const [usernameInput, setUsernameInput] = useState("");
  const [usernameLoading, setUsernameLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [authError, setAuthError] = useState("");
  const [authStatus, setAuthStatus] = useState("");
  const [resendCooldown, setResendCooldown] = useState(0);
  const [route, setRoute] = useState(getCurrentRoute);
  const [company, setCompany] = useState("");
  const [message, setMessage] = useState("");
  const [outcome, setOutcome] = useState("quit");
  const [postLoading, setPostLoading] = useState(false);
  const [posts, setPosts] = useState([]);
  const [postsLoading, setPostsLoading] = useState(firebaseConfigured);
  const [filter, setFilter] = useState("all");
  const [notice, setNotice] = useState(null);
  const [firebaseError, setFirebaseError] = useState("");
  // Set while a sign-in/up handler is steering navigation itself, so the
  // auth listener doesn't redirect underneath it.
  const authActionInFlight = useRef(false);
  const previousRoute = useRef(route);

  const profileLoading = Boolean(
    authUser?.emailVerified && profileUid !== authUser.uid,
  );

  const navigate = useCallback((nextRoute) => {
    const nextHash = `#/${nextRoute}`;
    if (window.location.hash === nextHash) {
      setRoute(nextRoute);
      return;
    }
    window.location.hash = nextHash;
  }, []);

  useEffect(() => {
    function updateRoute() {
      const nextRoute = getCurrentRoute();
      setRoute(nextRoute);
      // Keep messages that belong to the step we're moving into
      // (verify/profile); clear stale ones everywhere else.
      if (nextRoute !== "verify" && nextRoute !== "profile") {
        setAuthError("");
        setAuthStatus("");
      }
    }
    window.addEventListener("hashchange", updateRoute);
    return () => window.removeEventListener("hashchange", updateRoute);
  }, []);

  // Each new page starts at the top.
  useEffect(() => {
    if (previousRoute.current === route) return;
    previousRoute.current = route;
    scrollTo(0, { immediate: true });
  }, [route, scrollTo]);

  useEffect(() => {
    if (!firebaseConfigured) return undefined;
    let active = true;
    let unsubscribe = () => {};

    import("./lib/firebase.js")
      .then((api) => {
        if (!active) return;
        setFirebaseApi(api);
        unsubscribe = api.subscribeToUser(
          (user) => {
            if (!active) return;
            setAuthUser(toAuthState(user));
            if (!user?.emailVerified) setUsername("");
            if (
              user &&
              !authActionInFlight.current &&
              authRoutes.includes(getCurrentRoute())
            ) {
              // e.g. returning from a Google redirect, or already signed in.
              window.location.hash = user.emailVerified ? "#/home" : "#/verify";
            }
            setFirebaseError("");
            setAuthLoading(false);
          },
          (error) => {
            if (active) {
              const message = api.getAuthErrorMessage(error);
              setFirebaseError(message);
              setNotice({
                type: "error",
                text: `Could not connect to your account: ${message}`,
              });
              setAuthLoading(false);
              setPostsLoading(false);
            }
          },
        );
      })
      .catch((error) => {
        if (active) {
          setFirebaseError(error.message);
          setNotice({
            type: "error",
            text: `Could not load Firebase: ${error.message}`,
          });
          setAuthLoading(false);
          setPostsLoading(false);
        }
      });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const authUid = authUser?.uid;
  const authVerified = authUser?.emailVerified;

  useEffect(() => {
    if (!authUid || !authVerified || !firebaseApi) return undefined;

    let active = true;
    firebaseApi
      .getUserProfile(authUid)
      .then((profile) => {
        if (!active) return;
        const profileUsername = profile?.username || "";
        setUsername(profileUsername);
        setUsernameInput(
          profileUsername ||
            window.localStorage.getItem(pendingUsernameKey(authUid)) ||
            "",
        );
        setProfileUid(authUid);
      })
      .catch((error) => {
        if (active) {
          setProfileUid(authUid);
          setNotice({
            type: "error",
            text: `Could not load your profile: ${firebaseApi.getFirestoreErrorMessage(error)}`,
          });
        }
      });

    return () => {
      active = false;
    };
  }, [authUid, authVerified, firebaseApi]);

  useEffect(() => {
    if (!firebaseApi) return undefined;

    const unsubscribe = firebaseApi.subscribeToPosts(
      (items) => {
        setPosts(items);
        setFirebaseError("");
        setPostsLoading(false);
      },
      (error) => {
        const message = firebaseApi.getFirestoreErrorMessage(error);
        setFirebaseError(message);
        setNotice({
          type: "error",
          text: `Could not load stories: ${message}`,
        });
        setPostsLoading(false);
      },
    );
    return unsubscribe;
  }, [firebaseApi]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    window.localStorage.setItem("linkedout-theme", theme);
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", theme === "dark" ? "#14131c" : "#f7f6fb");
  }, [theme]);

  // Resend-verification cooldown ticker.
  useEffect(() => {
    if (resendCooldown <= 0) return undefined;
    const timer = window.setTimeout(
      () => setResendCooldown((seconds) => seconds - 1),
      1000,
    );
    return () => window.clearTimeout(timer);
  }, [resendCooldown]);

  const continueWithVerifiedAccount = useCallback(
    async (user) => {
      const profile = await firebaseApi.getUserProfile(user.uid);
      setProfileUid(user.uid);
      if (profile?.username) {
        window.localStorage.removeItem(pendingUsernameKey(user.uid));
        setUsername(profile.username);
        setUsernameInput(profile.username);
        setNotice({
          type: "success",
          text: `Welcome back, @${profile.username}.`,
        });
        navigate("home");
        return;
      }

      const pendingUsername =
        window.localStorage.getItem(pendingUsernameKey(user.uid)) || "";
      if (!pendingUsername) {
        setUsernameInput("");
        navigate("profile");
        return;
      }

      try {
        const claimed = await firebaseApi.claimUsername(
          user.uid,
          pendingUsername,
        );
        window.localStorage.removeItem(pendingUsernameKey(user.uid));
        setUsername(claimed);
        setUsernameInput(claimed);
        setNotice({
          type: "success",
          text: `You’re in as @${claimed}. Your email stays private.`,
        });
        navigate("home");
      } catch (error) {
        setUsernameInput(pendingUsername);
        setAuthError(firebaseApi.getFirestoreErrorMessage(error));
        navigate("profile");
      }
    },
    [firebaseApi, navigate],
  );

  // Notice verification without making people click "I've verified":
  // poll while the verify page is open, and re-check when the tab regains focus.
  const liveUser = authUser?.user;
  const waitingForVerification =
    route === "verify" && Boolean(liveUser) && !authVerified;

  useEffect(() => {
    if (!waitingForVerification || !firebaseApi) return undefined;
    let active = true;
    let checking = false;

    async function check() {
      if (checking || document.visibilityState === "hidden") return;
      checking = true;
      try {
        await liveUser.reload();
        if (!active || !liveUser.emailVerified) return;
        const refreshed = await firebaseApi.refreshUser(liveUser);
        if (!active) return;
        setAuthUser(toAuthState(refreshed));
        setAuthError("");
        await continueWithVerifiedAccount(refreshed);
      } catch {
        // Transient network errors are fine; the next tick retries.
      } finally {
        checking = false;
      }
    }

    const interval = window.setInterval(check, VERIFICATION_POLL_MS);
    window.addEventListener("focus", check);
    document.addEventListener("visibilitychange", check);
    return () => {
      active = false;
      window.clearInterval(interval);
      window.removeEventListener("focus", check);
      document.removeEventListener("visibilitychange", check);
    };
  }, [
    waitingForVerification,
    liveUser,
    firebaseApi,
    continueWithVerifiedAccount,
  ]);

  function toggleTheme() {
    setTheme((currentTheme) => (currentTheme === "light" ? "dark" : "light"));
  }

  function goToSection(selector) {
    if (route !== "home") {
      navigate("home");
      // Wait for the exit + enter page transition before gliding down.
      window.setTimeout(() => scrollTo(selector), 650);
      return;
    }
    scrollTo(selector);
  }

  function rememberPendingUsername(uid) {
    const requestedUsername = usernameInput.trim().toLowerCase();
    if (/^[a-z0-9_]{3,20}$/.test(requestedUsername)) {
      window.localStorage.setItem(pendingUsernameKey(uid), requestedUsername);
      return requestedUsername;
    }
    return "";
  }

  async function startVerification(user, requestedUsername) {
    navigate("verify");
    try {
      await firebaseApi.sendVerificationEmail(user);
      setResendCooldown(RESEND_COOLDOWN_SECONDS);
      setAuthStatus(
        requestedUsername
          ? `We sent a verification link to ${user.email}. Verify your email to claim @${requestedUsername}.`
          : `We sent a verification link to ${user.email}.`,
      );
    } catch (error) {
      setAuthError(firebaseApi.getAuthErrorMessage(error));
    }
  }

  async function handleAccountSubmit(event) {
    event.preventDefault();
    if (!firebaseApi) return;
    authActionInFlight.current = true;
    setAccountLoading(true);
    setAuthError("");
    setAuthStatus("");
    try {
      if (route === "signup") {
        const credential = await firebaseApi.createAccount(email, password, {
          remember,
        });
        setPassword("");
        const requestedUsername = rememberPendingUsername(credential.user.uid);
        await startVerification(credential.user, requestedUsername);
      } else {
        const credential = await firebaseApi.signIn(email, password, {
          remember,
        });
        setPassword("");
        if (!credential.user.emailVerified) {
          navigate("verify");
          setAuthStatus(
            `Please verify ${credential.user.email} before continuing.`,
          );
          return;
        }

        await continueWithVerifiedAccount(credential.user);
      }
    } catch (error) {
      setAuthError(firebaseApi.getAuthErrorMessage(error));
    } finally {
      authActionInFlight.current = false;
      setAccountLoading(false);
    }
  }

  async function handleGoogleSignIn() {
    if (!firebaseApi) return;
    authActionInFlight.current = true;
    setGoogleLoading(true);
    setAuthError("");
    setAuthStatus("");
    try {
      const credential = await firebaseApi.signInWithGoogle({ remember });
      if (!credential) return; // Redirecting to Google.
      const requestedUsername = rememberPendingUsername(credential.user.uid);
      if (!credential.user.emailVerified) {
        await startVerification(credential.user, requestedUsername);
        return;
      }
      await continueWithVerifiedAccount(credential.user);
    } catch (error) {
      if (!firebaseApi.isSilentAuthError(error)) {
        setAuthError(firebaseApi.getAuthErrorMessage(error));
      }
    } finally {
      authActionInFlight.current = false;
      setGoogleLoading(false);
    }
  }

  async function handleVerificationCheck() {
    if (!liveUser || !firebaseApi) return;
    setAccountLoading(true);
    setAuthError("");
    try {
      const refreshedUser = await firebaseApi.refreshUser(liveUser);
      setAuthUser(toAuthState(refreshedUser));
      if (!refreshedUser.emailVerified) {
        setAuthError(
          "Your email is not verified yet. Open the link in your inbox (check spam, too), then try again.",
        );
        return;
      }

      await continueWithVerifiedAccount(refreshedUser);
    } catch (error) {
      setAuthError(firebaseApi.getAuthErrorMessage(error));
    } finally {
      setAccountLoading(false);
    }
  }

  async function handleResendVerification() {
    if (!liveUser || !firebaseApi || resendCooldown > 0) return;
    setAccountLoading(true);
    setAuthError("");
    setAuthStatus("");
    try {
      await firebaseApi.sendVerificationEmail(liveUser);
      setResendCooldown(RESEND_COOLDOWN_SECONDS);
      setAuthStatus(
        `A new verification link is on its way to ${liveUser.email}.`,
      );
    } catch (error) {
      setAuthError(firebaseApi.getAuthErrorMessage(error));
    } finally {
      setAccountLoading(false);
    }
  }

  async function handleUsernameSubmit(event) {
    event.preventDefault();
    if (!authUser || !firebaseApi || !authUser.emailVerified) return;
    setUsernameLoading(true);
    setAuthError("");
    try {
      const claimed = await firebaseApi.claimUsername(
        authUser.uid,
        usernameInput,
      );
      window.localStorage.removeItem(pendingUsernameKey(authUser.uid));
      setUsername(claimed);
      setUsernameInput(claimed);
      setNotice({
        type: "success",
        text: `You’re in as @${claimed}. Your email stays private.`,
      });
      navigate("home");
    } catch (error) {
      setAuthError(firebaseApi.getFirestoreErrorMessage(error));
    } finally {
      setUsernameLoading(false);
    }
  }

  async function handleLogout({ next = "home" } = {}) {
    if (!firebaseApi) return;
    setSignOutLoading(true);
    try {
      await firebaseApi.signOutUser();
      setUsername("");
      setUsernameInput("");
      setProfileUid(null);
      setPassword("");
      setResendCooldown(0);
      setNotice({ type: "success", text: "You’ve been signed out." });
      navigate(next);
    } catch (error) {
      setNotice({
        type: "error",
        text: `Could not sign out: ${firebaseApi.getAuthErrorMessage(error)}`,
      });
    } finally {
      setSignOutLoading(false);
    }
  }

  async function handlePostSubmit(event) {
    event.preventDefault();
    if (!authUser || !username || !firebaseApi) return;
    setPostLoading(true);
    setNotice(null);
    try {
      await firebaseApi.createPost({
        username,
        company,
        message,
        outcome,
      });
      setCompany("");
      setMessage("");
      setNotice({
        type: "success",
        text: "Your story is out there. The form is ready whenever you want to share another.",
      });
      scrollTo("#stories");
    } catch (error) {
      setNotice({
        type: "error",
        text: `Your story could not be published: ${firebaseApi.getFirestoreErrorMessage(error)}`,
      });
    } finally {
      setPostLoading(false);
    }
  }

  const storyCharactersRemaining = Math.max(0, 20 - message.trim().length);

  function renderPage() {
    switch (route) {
      case "about":
        return <AboutPage onReadStories={() => goToSection("#stories")} />;
      case "signin":
      case "signup":
        return (
          <AccountPage
            mode={route}
            email={email}
            onEmailChange={setEmail}
            password={password}
            onPasswordChange={setPassword}
            username={usernameInput}
            onUsernameChange={setUsernameInput}
            remember={remember}
            onRememberChange={setRemember}
            configured={firebaseConfigured}
            connectionError={firebaseError}
            ready={Boolean(firebaseApi)}
            loading={accountLoading}
            googleLoading={googleLoading}
            error={authError}
            onSubmit={handleAccountSubmit}
            onGoogleSignIn={handleGoogleSignIn}
            firebaseApi={firebaseApi}
          />
        );
      case "reset":
        return (
          <ResetPasswordPage
            initialEmail={email}
            onEmailChange={setEmail}
            firebaseApi={firebaseApi}
            configured={firebaseConfigured}
          />
        );
      case "verify":
        return (
          <VerificationPage
            authUser={authUser}
            authLoading={authLoading}
            authStatus={authStatus}
            authError={authError}
            firebaseError={firebaseError}
            accountLoading={accountLoading}
            resendCooldown={resendCooldown}
            handleVerificationCheck={handleVerificationCheck}
            handleResendVerification={handleResendVerification}
            onUseDifferentAccount={() => handleLogout({ next: "signin" })}
          />
        );
      case "profile":
        return (
          <ProfilePage
            firebaseError={firebaseError}
            authUser={authUser}
            authLoading={authLoading || profileLoading}
            username={username}
            usernameInput={usernameInput}
            setUsernameInput={setUsernameInput}
            authError={authError}
            usernameLoading={usernameLoading}
            handleUsernameSubmit={handleUsernameSubmit}
            firebaseApi={firebaseApi}
          />
        );
      default:
        return (
          <>
            <Home
              authLoading={authLoading || profileLoading}
              authUser={authUser}
              username={username}
              company={company}
              setCompany={setCompany}
              outcome={outcome}
              setOutcome={setOutcome}
              message={message}
              setMessage={setMessage}
              storyCharactersRemaining={storyCharactersRemaining}
              postLoading={postLoading}
              handlePostSubmit={handlePostSubmit}
              onReadStories={() => goToSection("#stories")}
            />
            <Feed
              posts={posts}
              filter={filter}
              setFilter={setFilter}
              postsLoading={postsLoading}
              firebaseError={firebaseError}
              firebaseConfigured={firebaseConfigured}
              username={username}
              firebaseApi={firebaseApi}
              onWriteStory={() => goToSection("#join")}
            />
          </>
        );
    }
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="app-shell">
        <Header
          route={route}
          authUser={authUser}
          authLoading={authLoading}
          username={username}
          profileLoading={profileLoading}
          signOutLoading={signOutLoading}
          handleLogout={() => handleLogout()}
          theme={theme}
          toggleTheme={toggleTheme}
          onStoriesClick={() => goToSection("#stories")}
        />

        <main>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={route === "signup" ? "signin" : route}
              initial={{ opacity: 0, y: 14, filter: "blur(4px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              exit={{ opacity: 0, y: -8, filter: "blur(2px)" }}
              transition={{ duration: 0.32, ease: easeOutExpo }}
            >
              {renderPage()}
            </motion.div>
          </AnimatePresence>
        </main>

        <Footer />
      </div>
      <Toast notice={notice} onDismiss={() => setNotice(null)} />
    </MotionConfig>
  );
}

export default App;
