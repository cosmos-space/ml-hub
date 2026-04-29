"use client";

import { useNotifications } from "./NotificationContext";
import { useEffect, useState } from "react";

export default function NotificationBar() {
  const { notifications, removeNotification } = useNotifications();
  const [fadingOut, setFadingOut] = useState<Set<number>>(new Set());

  // Handle auto-removal with fade-out
  useEffect(() => {
    notifications.forEach((n) => {
      if (!fadingOut.has(n.id)) {
        // Start fading out after 4 seconds
        const fadeTimer = setTimeout(() => {
          setFadingOut((prev) => new Set(prev).add(n.id));
        }, 4000);

        // Remove after 5 seconds total
        const removeTimer = setTimeout(() => {
          removeNotification(n.id);
          setFadingOut((prev) => {
            const next = new Set(prev);
            next.delete(n.id);
            return next;
          });
        }, 5000);

        return () => {
          clearTimeout(fadeTimer);
          clearTimeout(removeTimer);
        };
      }
    });
  }, [notifications, fadingOut, removeNotification]);

  if (notifications.length === 0) return null;

  return (
    <div
      style={{
        position: "fixed",
        top: "1rem",
        right: "1rem",
        display: "flex",
        flexDirection: "column",
        gap: "0.5rem",
        zIndex: 50,
      }}
    >
      {notifications.map((n) => {
        let bg = "rgba(37,99,235,0.95)"; // info
        if (n.type === "success") bg = "rgba(22,163,74,0.95)";
        if (n.type === "error") bg = "rgba(220,38,38,0.95)";

        const isFadingOut = fadingOut.has(n.id);

        return (
          <div
            key={n.id}
            style={{
              minWidth: "220px",
              maxWidth: "320px",
              padding: "0.6rem 0.8rem",
              borderRadius: "0.75rem",
              background: bg,
              color: "#f9fafb",
              fontSize: 13,
              boxShadow: "0 10px 25px rgba(0,0,0,0.4)",
              display: "flex",
              alignItems: "flex-start",
              justifyContent: "space-between",
              gap: "0.5rem",
              opacity: isFadingOut ? 0 : 1,
              transform: isFadingOut ? "translateX(20px)" : "translateX(0)",
              transition: "opacity 0.3s ease-out, transform 0.3s ease-out",
            }}
          >
            <span style={{ flex: 1 }}>{n.message}</span>
            <button
              onClick={() => {
                removeNotification(n.id);
                setFadingOut((prev) => {
                  const next = new Set(prev);
                  next.delete(n.id);
                  return next;
                });
              }}
              style={{
                border: "none",
                background: "transparent",
                color: "inherit",
                cursor: "pointer",
                fontSize: 14,
                lineHeight: 1,
              }}
            >
              ×
            </button>
          </div>
        );
      })}
    </div>
  );
}
