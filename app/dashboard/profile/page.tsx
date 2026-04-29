"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useNotifications } from "../../NotificationContext";

function AccountSettings() {
  const { addNotification } = useNotifications();
  const [newUsername, setNewUsername] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSaveAccount = async () => {
    if (!newUsername && !newPassword) {
      addNotification("error", "Nothing to update in account settings.");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/account", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: newUsername || undefined,
          currentPassword: newPassword ? currentPassword : undefined,
          newPassword: newPassword || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        addNotification("error", data.error || "Failed to update account.");
      } else {
        addNotification("success", "Account details updated.");
        setNewPassword("");
        setCurrentPassword("");
      }
    } catch {
      addNotification("error", "Failed to update account.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      style={{
        borderTop: "1px solid rgba(31,41,55,0.9)",
        paddingTop: "1rem",
        marginTop: "0.5rem",
      }}
    >
      <h2
        style={{
          fontSize: "1rem",
          fontWeight: 600,
          marginBottom: "0.5rem",
        }}
      >
        Account settings
      </h2>
      <p
        style={{
          fontSize: 12,
          color: "#9ca3af",
          marginBottom: "0.75rem",
        }}
      >
        Change your username and password. Username must be unique.
      </p>

      <label
        style={{ display: "block", fontSize: 13, marginBottom: "0.25rem" }}
      >
        New username (optional)
      </label>
      <input
        type="text"
        value={newUsername}
        onChange={(e) => setNewUsername(e.target.value)}
        placeholder="New username"
        style={{
          width: "100%",
          marginBottom: "0.75rem",
          padding: "0.5rem 0.75rem",
          borderRadius: "0.5rem",
          border: "1px solid #4b5563",
          background: "var(--bg-main)",
          color: "#e5e7eb",
          fontSize: 14,
        }}
      />

      <label
        style={{ display: "block", fontSize: 13, marginBottom: "0.25rem" }}
      >
        Current password (required to change password)
      </label>
      <input
        type="password"
        value={currentPassword}
        onChange={(e) => setCurrentPassword(e.target.value)}
        placeholder="Current password"
        style={{
          width: "100%",
          marginBottom: "0.75rem",
          padding: "0.5rem 0.75rem",
          borderRadius: "0.5rem",
          border: "1px solid #4b5563",
          background: "var(--bg-main)",
          color: "#e5e7eb",
          fontSize: 14,
        }}
      />

      <label
        style={{ display: "block", fontSize: 13, marginBottom: "0.25rem" }}
      >
        New password (optional)
      </label>
      <input
        type="password"
        value={newPassword}
        onChange={(e) => setNewPassword(e.target.value)}
        placeholder="New password"
        style={{
          width: "100%",
          marginBottom: "0.75rem",
          padding: "0.5rem 0.75rem",
          borderRadius: "0.5rem",
          border: "1px solid #4b5563",
          background: "var(--bg-main)",
          color: "#e5e7eb",
          fontSize: 14,
        }}
      />

      <button
        onClick={handleSaveAccount}
        disabled={saving}
        style={{
          padding: "0.45rem 0.9rem",
          borderRadius: "999px",
          border: "none",
          background:
            "linear-gradient(135deg, var(--accent-1), var(--accent-2))",
          color: "var(--bg-main)",
          fontSize: 13,
          fontWeight: 600,
          cursor: saving ? "default" : "pointer",
          opacity: saving ? 0.7 : 1,
        }}
      >
        {saving ? "Updating…" : "Update account"}
      </button>
    </div>
  );
}

export default function ProfilePage() {
  const router = useRouter();
  const { addNotification } = useNotifications();
  const [loading, setLoading] = useState(true);
  const [username, setUsername] = useState("");
  const [bio, setBio] = useState("");
  const [theme, setTheme] = useState<
    | "slate_galaxy"
    | "papyrus_beige"
    | "sour_gum"
    | "seagrass"
    | "cotton_candy"
    | "lavender_fields"
    | "classic_bw"
  >("slate_galaxy");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [notifyNewArticles, setNotifyNewArticles] = useState(true);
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
      if (data.theme) {
        setTheme(data.theme);
      }
      if (data.avatar_url) {
        setAvatarUrl(data.avatar_url);
      }
      if (data.notify_new_articles !== undefined) {
        setNotifyNewArticles(data.notify_new_articles === 1);
      }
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
        body: JSON.stringify({ bio, theme, avatar_url: avatarUrl, notify_new_articles: notifyNewArticles ? 1 : 0 }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to save profile.");
        addNotification("error", data.error || "Failed to save profile.");
      } else {
        if (typeof window !== "undefined") {
          localStorage.setItem("user_theme", theme);
          document.body.dataset.theme = theme;
        }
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
        background: "var(--bg-main)",
        color: "#e5e7eb",
      }}
    >
      <div
        style={{
          padding: "2rem",
          borderRadius: "1rem",
          border: "1px solid rgba(148,163,184,0.4)",
          background: "var(--bg-card)",
          minWidth: "320px",
        }}
      >
        <h1 style={{ fontSize: "1.5rem", marginBottom: "1rem" }}>Profile</h1>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "0.75rem",
            marginBottom: "0.75rem",
          }}
        >
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: "999px",
              overflow: "hidden",
              border: "2px solid rgba(148,163,184,0.6)",
              background: "#020617",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 20,
              color: "#9ca3af",
            }}
          >
            {avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={avatarUrl}
                alt={username || "Avatar"}
                style={{ width: "100%", height: "100%", objectFit: "cover" }}
              />
            ) : (
              (username || "?").slice(0, 1).toUpperCase()
            )}
          </div>
          <div>
            <p
              style={{
                fontSize: 13,
                color: "#9ca3af",
                marginBottom: "0.2rem",
              }}
            >
              Signed in as{" "}
              <span style={{ color: "#e5e7eb" }}>{username}</span>
            </p>
          </div>
        </div>

        <label style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
          Avatar image URL
        </label>
        <input
          type="url"
          value={avatarUrl ?? ""}
          onChange={(e) => setAvatarUrl(e.target.value || null)}
          placeholder="https://example.com/avatar.jpg"
          style={{
            width: "100%",
            marginBottom: "0.75rem",
            padding: "0.5rem 0.75rem",
            borderRadius: "0.5rem",
            border: "1px solid #4b5563",
            background: "var(--bg-main)",
            color: "#e5e7eb",
            fontSize: 14,
          }}
        />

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
            background: "var(--bg-main)",
            color: "#e5e7eb",
            fontSize: 14,
          }}
        />

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "0.5rem",
            marginBottom: "0.75rem",
          }}
        >
          <input
            type="checkbox"
            id="notify-new-articles"
            checked={notifyNewArticles}
            onChange={(e) => setNotifyNewArticles(e.target.checked)}
            style={{
              width: 16,
              height: 16,
              accentColor: "var(--accent-1)",
            }}
          />
          <label
            htmlFor="notify-new-articles"
            style={{
              fontSize: 14,
              color: "#e5e7eb",
              cursor: "pointer",
            }}
          >
            Email me when new articles are published
          </label>
        </div>

        <div style={{ height: "2rem" }} />

        <div style={{ height: "1.5rem" }} />
        <label
          style={{
            display: "block",
            fontSize: 14,
            marginBottom: "0.5rem",
          }}
        >
          Theme
        </label>
        <select
          value={theme}
          onChange={(e) =>
            setTheme(e.target.value as typeof theme)
          }
          style={{
            width: "100%",
            padding: "0.5rem 0.75rem",
            borderRadius: "0.5rem",
            border: "1px solid #4b5563",
            background: "var(--bg-main)",
            color: "#e5e7eb",
            fontSize: 14,
          }}
        >
          <option value="slate_galaxy">Slate Galaxy (default)</option>
          <option value="papyrus_beige">Papyrus Beige</option>
          <option value="sour_gum">Sour Gum</option>
          <option value="seagrass">Seagrass</option>
          <option value="cotton_candy">Cotton Candy</option>
          <option value="lavender_fields">Lavender Fields</option>
          <option value="classic_bw">Classic Black &amp; White</option>
        </select>
        <div style={{ height: "2rem" }} />

        {/* Account settings: username + password */}
        <AccountSettings />

        <div style={{ height: "1.5rem" }} />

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

        <div style={{ marginTop: "0.75rem", display: "flex", gap: "0.5rem" }}>
          <button
            onClick={saveProfile}
            disabled={loading}
            style={{
              padding: "0.6rem 1.2rem",
              borderRadius: "999px",
              border: "none",
              background:
                "linear-gradient(135deg, var(--accent-1), var(--accent-2))",
              color: "var(--bg-main)",
              fontWeight: 600,
              cursor: loading ? "default" : "pointer",
            }}
          >
            {loading ? "Saving…" : "Save profile"}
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
      </div>
    </main>
  );
}
