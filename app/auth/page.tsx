"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useNotifications } from "../NotificationContext";
import { authFetch } from "@/lib/api";

export default function AuthPage() {
  const router = useRouter();
  const { addNotification } = useNotifications();

  const handleResendVerification = async () => {
    if (!email) {
      setError("Enter your email first, then click Resend verification.");
      return;
    }
    try {
      const res = await fetch("/api/auth/resend-verification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg =
          data.error ||
          "Failed to resend verification email. Please try again.";
        setError(msg);
        addNotification("error", msg);
      } else {
        const msg =
          data.message ||
          "If an account exists with that email and is not yet verified, a new verification email has been sent.";
        setMessage(msg);
        addNotification("success", msg);
      }
    } catch {
      const msg =
        "Failed to resend verification email. Please check your connection and try again.";
      setError(msg);
      addNotification("error", msg);
    }
  };
  const [mode, setMode] = useState<"login" | "signup">("signup");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleAuth = async () => {
    if (mode === "signup" && (!username || !email || !password)) {
      setError("Username, email and password are required.");
      return;
    }
    if (mode === "login" && (!email || !password)) {
      setError("Email and password are required.");
      return;
    }

    // Client-side validation
    if (mode === "signup") {
      const usernamePattern = /^[A-Za-z0-9_]{3,32}$/;
      if (!usernamePattern.test(username)) {
        setError(
          "Username must be 3–32 characters and use only letters, numbers, and underscores."
        );
        return;
      }
      if (password.length < 6) {
        setError("Password must be at least 6 characters long.");
        return;
      }
    } else {
      if (password.length < 6) {
        setError("Password must be at least 6 characters long.");
        return;
      }
    }

    setLoading(true);
    setError(null);
    setMessage(null);

    try {
      if (mode === "signup") {
        const res = await authFetch("/api/auth/signup", {
          method: "POST",
          body: JSON.stringify({ username, email, password }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Failed to sign up.");
        }

        const msg =
          data.message ||
          "Sign-up successful. Please check your email and verify your address within 5 minutes.";
        setMessage(msg);
        addNotification("success", msg);
        // Do NOT log in yet; user must verify via email, then come back to log in.
      } else {
        const res = await authFetch("/api/auth/login", {
          method: "POST",
          body: JSON.stringify({ email, password }),
        });
        const data = await res.json();

        if (res.status === 403) {
          const msg =
            data.error ||
            "Please verify your email before logging in. You can resend verification email below.";
          setError(msg);
          addNotification("error", msg);
          return;
        }

        if (!res.ok) {
          throw new Error(data.error || "Failed to log in.");
        }

        if (data.token) {
          localStorage.setItem("auth_token", data.token);
        }

        const msg = "Login successful!";
        setMessage(msg);
        addNotification("success", msg);
        setTimeout(() => router.push("/dashboard"), 800);
      }
    } catch (err: unknown) {
      const error = err as Error;
      const msg = error.message || "Something went wrong";
      setError(msg);
      addNotification("error", msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "var(--bg-main)",
        padding: "1.5rem",
        color: "#e5e7eb",
        fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: "420px",
          padding: "1.5rem",
          borderRadius: "1rem",
          background: "var(--bg-card)",
          boxShadow: "0 20px 40px rgba(0,0,0,0.6)",
          border: "1px solid rgba(148,163,184,0.4)",
        }}
      >
        <h1
          style={{
            fontSize: "1.75rem",
            fontWeight: 700,
            marginBottom: "0.25rem",
          }}
        >
          {mode === "signup" ? "Create an account" : "Welcome back"}
        </h1>
        <p style={{ color: "#9ca3af", marginBottom: "1.5rem", fontSize: 14 }}>
          {mode === "signup"
            ? "Sign up to start using Machine Learning Hub."
            : "Log in to continue your ML learning journey."}
        </p>

        {mode === "signup" && (
          <>
            <label
              style={{ display: "block", fontSize: 14, marginBottom: "0.25rem" }}
            >
              Username
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="your_username"
              style={{
                width: "100%",
                padding: "0.6rem 0.8rem",
                borderRadius: "0.5rem",
                border: "1px solid #4b5563",
                background: "#020617",
                color: "#e5e7eb",
                marginBottom: "0.9rem",
                fontSize: 14,
              }}
            />
          </>
        )}

        <label
          style={{ display: "block", fontSize: 14, marginBottom: "0.25rem" }}
        >
          Email
        </label>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          style={{
            width: "100%",
            padding: "0.6rem 0.8rem",
            borderRadius: "0.5rem",
            border: "1px solid #4b5563",
            background: "#020617",
            color: "#e5e7eb",
            marginBottom: "0.9rem",
            fontSize: 14,
          }}
        />

        <label
          style={{ display: "block", fontSize: 14, marginBottom: "0.25rem" }}
        >
          Password
        </label>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="••••••••"
          style={{
            width: "100%",
            padding: "0.6rem 0.8rem",
            borderRadius: "0.5rem",
            border: "1px solid #4b5563",
            background: "#020617",
            color: "#e5e7eb",
            marginBottom: "1.2rem",
            fontSize: 14,
          }}
        />

        {error && (
          <div
            style={{
              marginBottom: "0.8rem",
              padding: "0.5rem 0.75rem",
              borderRadius: "0.5rem",
              fontSize: 13,
              background: "rgba(239,68,68,0.1)",
              color: "#fca5a5",
              border: "1px solid rgba(248,113,113,0.6)",
            }}
          >
            {error}
          </div>
        )}

        {message && (
          <div
            style={{
              marginBottom: "0.8rem",
              padding: "0.5rem 0.75rem",
              borderRadius: "0.5rem",
              fontSize: 13,
              background: "rgba(34,197,94,0.08)",
              color: "#bbf7d0",
              border: "1px solid rgba(74,222,128,0.6)",
            }}
          >
            {message}
          </div>
        )}

        <button
          onClick={handleAuth}
          disabled={loading}
          style={{
            width: "100%",
            padding: "0.7rem 1rem",
            borderRadius: "999px",
            border: "none",
            cursor: loading ? "default" : "pointer",
            fontWeight: 600,
            fontSize: 15,
            background:
              "linear-gradient(135deg, var(--accent-1), var(--accent-2))",
            color: "#020617",
            opacity: loading ? 0.7 : 1,
            marginBottom: "0.75rem",
          }}
        >
          {loading
            ? mode === "signup"
              ? "Creating account..."
              : "Logging in..."
            : mode === "signup"
            ? "Sign Up"
            : "Login"}
        </button>

        <button
          type="button"
          onClick={() =>
            setMode((prev) => (prev === "signup" ? "login" : "signup"))
          }
          style={{
            width: "100%",
            padding: "0.55rem 1rem",
            borderRadius: "999px",
            border: "1px solid #4b5563",
            background: "transparent",
            color: "#e5e7eb",
            fontSize: 13,
            cursor: "pointer",
            marginBottom: "0.5rem",
          }}
        >
          {mode === "signup"
            ? "Already have an account? Switch to Login"
            : "Need an account? Switch to Sign Up"}
        </button>

        {mode === "login" && (
          <button
            type="button"
            onClick={handleResendVerification}
            style={{
              width: "100%",
              padding: "0.45rem 1rem",
              borderRadius: "999px",
              border: "1px solid #4b5563",
              background: "transparent",
              color: "#9ca3af",
              fontSize: 13,
              cursor: "pointer",
              marginBottom: "0.5rem",
            }}
          >
            Resend verification email
          </button>
        )}

        <button
          type="button"
          onClick={() => router.push("/")}
          style={{
            width: "100%",
            padding: "0.45rem 1rem",
            borderRadius: "999px",
            border: "none",
            background: "transparent",
            color: "#9ca3af",
            fontSize: 13,
            textDecoration: "underline",
            cursor: "pointer",
          }}
        >
          Back to Landing Page
        </button>
      </div>
    </main>
  );
}