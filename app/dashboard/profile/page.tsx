"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useNotifications } from "../../NotificationContext";

export default function ProfilePage() {
  const router = useRouter();
  const { addNotification } = useNotifications();
  const [loading, setLoading] = useState(true);
  const [username, setUsername] = useState("");
  const [bio, setBio] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadProfile = async () => {
      const meRes = await fetch("/api/auth/me");
      const meData = await meRes.json();
      if (!meData.user) {
        router.push("/auth");
        return;
      }
      setUsername(meData.user.username ?? meData.user.email ?? "");

      const res = await fetch("/api/profile");
      if (!res.ok) {
        const data = await res.json();
        if (data.error) {
          setError(data.error);
        }
        setLoading(false);
        return;
      }
      const data = await res.json();
      setBio(data.bio ?? "");
      setLoading(false);
    };

    loadProfile();
  }, [router]);

  const saveProfile = async () => {
    setLoading(true);
    setError(null);
    setMessage(null);

    try {
      const res = await fetch("/api/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bio }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to save profile.");
        addNotification("error", data.error || "Failed to save profile.");
      } else {
        setMessage("Profile saved.");
        addNotification("success", "Profile saved successfully!");
      }
    } catch {
      setError("Failed to save profile.");
      addNotification("error", "Failed to save profile.");
    }

    setLoading(false);
  };

  if (loading) {
    return (
      <main
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#0f172a",
          color: "#e5e7eb",
        }}
      >
        <p>Loading profile…</p>
      </main>
    );
  }

  return (
    <main
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#0f172a",
        color: "#e5e7eb",
      }}
    >
      <div
        style={{
          padding: "2rem",
          borderRadius: "1rem",
          border: "1px solid rgba(148,163,184,0.4)",
          background: "rgba(15,23,42,0.95)",
          minWidth: "320px",
        }}
      >
        <h1 style={{ fontSize: "1.5rem", marginBottom: "1rem" }}>Profile</h1>

        <p
          style={{
            fontSize: 13,
            color: "#9ca3af",
            marginBottom: "0.5rem",
          }}
        >
          Username: <span style={{ color: "#e5e7eb" }}>{username}</span>
        </p>

        <label style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
          Bio
        </label>
        <textarea
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          rows={4}
          style={{
            width: "100%",
            marginBottom: "0.75rem",
            padding: "0.5rem 0.75rem",
            borderRadius: "0.5rem",
            border: "1px solid #4b5563",
            background: "#020617",
            color: "#e5e7eb",
          }}
        />

        {error && (
          <div style={{ color: "#fca5a5", marginBottom: "0.75rem", fontSize: 13 }}>
            {error}
          </div>
        )}
        {message && (
          <div style={{ color: "#bbf7d0", marginBottom: "0.75rem", fontSize: 13 }}>
            {message}
          </div>
        )}

        <button
          onClick={saveProfile}
          disabled={loading}
          style={{
            padding: "0.6rem 1.2rem",
            borderRadius: "999px",
            border: "none",
            background: "linear-gradient(135deg, #22c55e, #38bdf8)",
            color: "#020617",
            fontWeight: 600,
            cursor: loading ? "default" : "pointer",
            marginRight: "0.5rem",
          }}
        >
          {loading ? "Saving…" : "Save"}
        </button>

        <button
          type="button"
          onClick={() => router.push("/dashboard")}
          style={{
            padding: "0.6rem 1.2rem",
            borderRadius: "999px",
            border: "1px solid #4b5563",
            background: "transparent",
            color: "#e5e7eb",
            fontWeight: 500,
            cursor: "pointer",
          }}
        >
          Back to dashboard
        </button>
      </div>
    </main>
  );
}
