"use client";

import { useEffect, useState } from "react";
import { useNotifications } from "./NotificationContext";

type Notification = {
  id: string;
  type: string;
  title: string;
  message: string;
  article_id?: string;
  created_at: string;
};

export default function NotificationCenter() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const { addNotification } = useNotifications();

  useEffect(() => {
    const loadNotifications = async () => {
      try {
        const res = await fetch("/api/notifications");
        const data = await res.json();
        setNotifications(data.notifications || []);
      } catch (error) {
        console.error("Failed to load notifications:", error);
      } finally {
        setLoading(false);
      }
    };

    loadNotifications();

    // Check for new notifications every 30 seconds
    const interval = setInterval(loadNotifications, 30000);
    return () => clearInterval(interval);
  }, []);

  const dismissNotification = async (notificationId: string) => {
    try {
      const res = await fetch("/api/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notificationId }),
      });

      if (res.ok) {
        setNotifications((prev) => prev.filter((n) => n.id !== notificationId));
      }
    } catch (error) {
      console.error("Failed to dismiss notification:", error);
    }
  };

  const handleNotificationClick = (notification: Notification) => {
    if (notification.type === "new_article" && notification.article_id) {
      // Navigate to article (you'll need to implement routing)
      window.location.href = `/articles/${notification.article_id}`;
    }
    dismissNotification(notification.id);
  };

  if (loading || notifications.length === 0) {
    return null;
  }

  return (
    <div
      style={{
        position: "fixed",
        top: "1rem",
        right: "1rem",
        zIndex: 1000,
        display: "flex",
        flexDirection: "column",
        gap: "0.5rem",
        maxWidth: "320px",
      }}
    >
      {notifications.map((notification) => (
        <div
          key={notification.id}
          style={{
            borderRadius: "0.75rem",
            border: "1px solid rgba(55,65,81,0.9)",
            background: "rgba(15,23,42,0.98)",
            padding: "1rem",
            boxShadow: "0 10px 25px rgba(0,0,0,0.5)",
            cursor: "pointer",
            transition: "all 0.2s ease",
          }}
          onClick={() => handleNotificationClick(notification)}
          onMouseEnter={(e) => {
            e.currentTarget.style.transform = "translateY(-2px)";
            e.currentTarget.style.boxShadow = "0 12px 30px rgba(0,0,0,0.6)";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = "translateY(0)";
            e.currentTarget.style.boxShadow = "0 10px 25px rgba(0,0,0,0.5)";
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-start",
              marginBottom: "0.5rem",
            }}
          >
            <h4
              style={{
                margin: 0,
                fontSize: "0.9rem",
                fontWeight: 600,
                color: "#e5e7eb",
              }}
            >
              {notification.title}
            </h4>
            <button
              onClick={(e) => {
                e.stopPropagation();
                dismissNotification(notification.id);
              }}
              style={{
                background: "none",
                border: "none",
                color: "#9ca3af",
                cursor: "pointer",
                fontSize: "1.2rem",
                padding: "0",
                lineHeight: "1",
                width: "20px",
                height: "20px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              ×
            </button>
          </div>
          <p
            style={{
              margin: 0,
              fontSize: "0.8rem",
              color: "#9ca3af",
              lineHeight: "1.4",
            }}
          >
            {notification.message}
          </p>
          <div
            style={{
              fontSize: "0.7rem",
              color: "#6b7280",
              marginTop: "0.5rem",
            }}
          >
            {new Date(notification.created_at).toLocaleString()}
          </div>
        </div>
      ))}
    </div>
  );
}
