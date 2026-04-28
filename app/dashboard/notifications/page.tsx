"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useNotifications } from "../../NotificationContext";

type Notification = {
  id: string;
  type: string;
  title: string;
  message: string;
  article_id?: string;
  created_at: string;
  dismissed: boolean;
};

export default function NotificationsPage() {
  const router = useRouter();
  const { addNotification } = useNotifications();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "unread" | "archived">("unread");

  const loadNotifications = async () => {
    setLoading(true);
    try {
      const includeDismissed = filter === "all" || filter === "archived";
      const res = await fetch(`/api/notifications?includeDismissed=${includeDismissed}`);
      const data = await res.json();
      
      let filteredNotifications = data.notifications || [];
      
      if (filter === "unread") {
        filteredNotifications = filteredNotifications.filter((n: Notification) => !n.dismissed);
      } else if (filter === "archived") {
        filteredNotifications = filteredNotifications.filter((n: Notification) => n.dismissed);
      }
      
      setNotifications(filteredNotifications);
    } catch (error) {
      console.error("Failed to load notifications:", error);
      addNotification("error", "Failed to load notifications");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotifications();
  }, [filter, loadNotifications]);

  const handleNotificationAction = async (notificationId: string, action: "dismiss" | "delete") => {
    try {
      const res = await fetch("/api/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notificationId, action: action === "delete" ? "delete" : undefined }),
      });

      if (res.ok) {
        setNotifications((prev) => prev.filter((n) => n.id !== notificationId));
        addNotification("success", action === "delete" ? "Notification deleted" : "Notification dismissed");
      } else {
        addNotification("error", "Failed to update notification");
      }
    } catch (error) {
      console.error("Failed to update notification:", error);
      addNotification("error", "Failed to update notification");
    }
  };

  const handleNotificationClick = (notification: Notification) => {
    if (notification.type === "new_article" && notification.article_id) {
      router.push(`/articles/${notification.article_id}`);
    }
    if (!notification.dismissed) {
      handleNotificationAction(notification.id, "dismiss");
    }
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case "welcome":
        return "👋";
      case "new_article":
        return "📝";
      default:
        return "🔔";
    }
  };

  return (
    <main
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        background: "#020617",
        color: "#e5e7eb",
        fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
      }}
    >
      {/* Header */}
      <header
        style={{
          borderBottom: "1px solid rgba(31,41,55,0.9)",
          padding: "0.75rem 1.75rem",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          background:
            "linear-gradient(to right, rgba(15,23,42,0.97), rgba(15,23,42,0.9))",
        }}
      >
        <div style={{ display: "flex", alignItems: "baseline", gap: "0.5rem" }}>
          <span style={{ fontWeight: 700, letterSpacing: "0.05em" }}>
            ML HUB
          </span>
          <span
            style={{
              fontSize: 12,
              color: "#9ca3af",
              padding: "0.1rem 0.45rem",
              borderRadius: "999px",
              border: "1px solid rgba(55,65,81,0.9)",
            }}
          >
            Notifications
          </span>
        </div>

        <button
          onClick={() => router.push("/dashboard")}
          style={{
            padding: "0.4rem 0.9rem",
            borderRadius: "999px",
            border: "1px solid rgba(75,85,99,0.9)",
            background: "transparent",
            color: "#e5e7eb",
            cursor: "pointer",
            fontSize: 13,
          }}
        >
          Back to Dashboard
        </button>
      </header>

      {/* Main layout: sidebar + content */}
      <div style={{ display: "flex", flex: 1, minHeight: 0 }}>
        {/* Sidebar */}
        <aside
          style={{
            width: 220,
            borderRight: "1px solid rgba(31,41,55,0.9)",
            padding: "1.25rem 1rem",
            background:
              "radial-gradient(circle at top, rgba(15,23,42,0.98), #020617)",
          }}
        >
          <nav
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "0.35rem",
              fontSize: 14,
            }}
          >
            <span
              style={{
                fontSize: 11,
                textTransform: "uppercase",
                letterSpacing: "0.08em",
                color: "#6b7280",
                marginBottom: "0.45rem",
              }}
            >
              Overview
            </span>

            <button
              onClick={() => router.push("/dashboard")}
              style={{
                textAlign: "left",
                padding: "0.45rem 0.75rem",
                borderRadius: "0.55rem",
                border: "none",
                background: "transparent",
                color: "#cbd5f5",
                cursor: "pointer",
                fontSize: 13,
              }}
            >
              Dashboard home
            </button>

            <button
              onClick={() => router.push("/dashboard/articles")}
              style={{
                textAlign: "left",
                padding: "0.45rem 0.75rem",
                borderRadius: "0.55rem",
                border: "none",
                background: "transparent",
                color: "#cbd5f5",
                cursor: "pointer",
                fontSize: 13,
              }}
            >
              Articles
            </button>

            <button
              onClick={() => router.push("/dashboard/profile")}
              style={{
                textAlign: "left",
                padding: "0.45rem 0.75rem",
                borderRadius: "0.55rem",
                border: "none",
                background: "transparent",
                color: "#cbd5f5",
                cursor: "pointer",
                fontSize: 13,
              }}
            >
              Profile
            </button>

            <span
              style={{
                fontSize: 11,
                textTransform: "uppercase",
                letterSpacing: "0.08em",
                color: "#6b7280",
                marginTop: "1rem",
                marginBottom: "0.45rem",
              }}
            >
              Notifications
            </span>

            <button
              style={{
                textAlign: "left",
                padding: "0.45rem 0.75rem",
                borderRadius: "0.55rem",
                border: "none",
                background: "rgba(15,23,42,0.9)",
                color: "#e5e7eb",
                cursor: "default",
                fontSize: 13,
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <span>All notifications</span>
              <span style={{ fontSize: 10, color: "#9ca3af" }}>Now</span>
            </button>
          </nav>
        </aside>

        {/* Content area */}
        <section
          style={{
            flex: 1,
            padding: "1.5rem 2rem",
            overflowY: "auto",
            background:
              "radial-gradient(circle at top left, rgba(30,64,175,0.15), transparent 55%), #020617",
          }}
        >
          {/* Page title + filters */}
          <div style={{ marginBottom: "1.5rem" }}>
            <h1
              style={{
                fontSize: "1.8rem",
                fontWeight: 700,
                marginBottom: "0.25rem",
              }}
            >
              Notifications
            </h1>
            <p style={{ fontSize: 14, color: "#9ca3af", marginBottom: "1rem" }}>
              Manage your notifications and stay updated with the latest activity.
            </p>

            {/* Filter tabs */}
            <div
              style={{
                display: "flex",
                gap: "0.5rem",
                borderBottom: "1px solid rgba(31,41,55,0.9)",
              }}
            >
              {[
                { key: "unread", label: "Unread" },
                { key: "archived", label: "Archived" },
                { key: "all", label: "All" },
              ].map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => setFilter(tab.key as "all" | "unread" | "archived")}
                  style={{
                    padding: "0.75rem 1rem",
                    border: "none",
                    background: "transparent",
                    color: filter === tab.key ? "#e5e7eb" : "#6b7280",
                    borderBottom: filter === tab.key ? "2px solid #38bdf8" : "2px solid transparent",
                    cursor: "pointer",
                    fontSize: 14,
                    fontWeight: filter === tab.key ? 600 : 400,
                    transition: "all 0.2s ease",
                  }}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Notifications list */}
          {loading ? (
            <div style={{ textAlign: "center", padding: "2rem", color: "#9ca3af" }}>
              Loading notifications...
            </div>
          ) : notifications.length === 0 ? (
            <div
              style={{
                borderRadius: "0.9rem",
                border: "1px dashed rgba(75,85,99,0.9)",
                padding: "2rem",
                background:
                  "linear-gradient(135deg, rgba(15,23,42,0.95), rgba(15,23,42,0.9))",
                textAlign: "center",
                color: "#9ca3af",
              }}
            >
              <div style={{ fontSize: "2rem", marginBottom: "1rem" }}>📭</div>
              <h3 style={{ marginBottom: "0.5rem", color: "#e5e7eb" }}>
                No {filter === "all" ? "" : filter} notifications
              </h3>
              <p>
                {filter === "unread"
                  ? "You're all caught up! No new notifications."
                  : filter === "archived"
                  ? "No archived notifications yet."
                  : "No notifications to display."}
              </p>
            </div>
          ) : (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "0.75rem",
              }}
            >
              {notifications.map((notification) => (
                <div
                  key={notification.id}
                  style={{
                    borderRadius: "0.75rem",
                    border: notification.dismissed
                      ? "1px solid rgba(55,65,81,0.5)"
                      : "1px solid rgba(59,130,246,0.5)",
                    background: notification.dismissed
                      ? "rgba(15,23,42,0.6)"
                      : "rgba(15,23,42,0.96)",
                    padding: "1rem 1.25rem",
                    opacity: notification.dismissed ? 0.7 : 1,
                    cursor: notification.type === "new_article" ? "pointer" : "default",
                    transition: "all 0.2s ease",
                  }}
                  onClick={() => handleNotificationClick(notification)}
                  onMouseEnter={(e) => {
                    if (notification.type === "new_article") {
                      e.currentTarget.style.transform = "translateY(-2px)";
                      e.currentTarget.style.boxShadow = "0 4px 12px rgba(0,0,0,0.3)";
                    }
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = "translateY(0)";
                    e.currentTarget.style.boxShadow = "none";
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "flex-start",
                      gap: "1rem",
                    }}
                  >
                    <div
                      style={{
                        fontSize: "1.5rem",
                        flexShrink: 0,
                        marginTop: "0.25rem",
                      }}
                    >
                      {getNotificationIcon(notification.type)}
                    </div>
                    <div style={{ flex: 1 }}>
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "flex-start",
                          marginBottom: "0.5rem",
                        }}
                      >
                        <h3
                          style={{
                            margin: 0,
                            fontSize: "1rem",
                            fontWeight: 600,
                            color: "#e5e7eb",
                          }}
                        >
                          {notification.title}
                        </h3>
                        <div style={{ display: "flex", gap: "0.5rem" }}>
                          {!notification.dismissed && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleNotificationAction(notification.id, "dismiss");
                              }}
                              style={{
                                padding: "0.25rem 0.5rem",
                                borderRadius: "0.25rem",
                                border: "1px solid rgba(75,85,99,0.9)",
                                background: "transparent",
                                color: "#9ca3af",
                                fontSize: 11,
                                cursor: "pointer",
                              }}
                            >
                              Archive
                            </button>
                          )}
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleNotificationAction(notification.id, "delete");
                            }}
                            style={{
                              padding: "0.25rem 0.5rem",
                              borderRadius: "0.25rem",
                              border: "1px solid rgba(239,68,68,0.5)",
                              background: "transparent",
                              color: "#ef4444",
                              fontSize: 11,
                              cursor: "pointer",
                            }}
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                      <p
                        style={{
                          margin: 0,
                          fontSize: "0.9rem",
                          color: "#9ca3af",
                          lineHeight: "1.5",
                          marginBottom: "0.5rem",
                        }}
                      >
                        {notification.message}
                      </p>
                      <div
                        style={{
                          fontSize: "0.75rem",
                          color: "#6b7280",
                        }}
                      >
                        {new Date(notification.created_at).toLocaleString()}
                        {notification.dismissed && " • Archived"}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
