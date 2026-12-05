/**
 * QueueFlow - Role-Based Access Control (Client-Side Auth Guard)
 * --------------------------------------------------------------------------
 * Protects staff.html and admin.html while keeping index.html, user.html,
 * track.html, and display.html 100% public.
 */
const QueueAuth = (() => {
  const SESSION_KEY = "queueflow_auth_session_v1";

  // Demo Hackathon Credentials
  const DEMO_USERS = [
    { username: "admin", pin: "1234", role: "admin", displayName: "Branch Admin" },
    { username: "staff", pin: "1234", role: "staff", displayName: "Counter Staff" }
  ];

  function getSession() {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed && parsed.authenticated ? parsed : null;
    } catch {
      return null;
    }
  }

  function isAuthenticated() {
    return Boolean(getSession());
  }

  function login(username, pin) {
    const cleanUser = String(username || "").trim().toLowerCase();
    const cleanPin = String(pin || "").trim();

    const match = DEMO_USERS.find(
      (u) => u.username === cleanUser && u.pin === cleanPin
    );

    if (!match) {
      return { ok: false, error: "Invalid username or PIN. Try admin / 1234." };
    }

    const session = {
      authenticated: true,
      username: match.username,
      role: match.role,
      displayName: match.displayName,
      loginAt: Date.now()
    };

    try {
      localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    } catch (err) {
      return { ok: false, error: "Unable to save session in this browser." };
    }

    return { ok: true, session };
  }

  function logout(redirectUrl = "staff-login.html") {
    try {
      localStorage.removeItem(SESSION_KEY);
    } catch {
      // Ignore storage errors
    }
    if (redirectUrl) {
      window.location.replace(redirectUrl);
    }
  }

  function requireAuth() {
    if (!isAuthenticated()) {
      window.location.replace("staff-login.html");
      return false;
    }
    return true;
  }

  return {
    getSession,
    isAuthenticated,
    login,
    logout,
    requireAuth
  };
})();
