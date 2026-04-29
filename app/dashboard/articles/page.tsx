"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useNotifications } from "../../NotificationContext";
import { authFetch } from "@/lib/api";

type User = {
  id: string;
  username: string;
  email: string;
  is_admin?: boolean;
};

type Article = {
  id: string;
  title: string;
  slug: string;
  views: number;
  author_name?: string;
  author_avatar_url?: string;
};
type ArticleEditorProps = {
  onSuccess: (articles: Article[]) => void;
};

function ArticleEditor({ onSuccess }: ArticleEditorProps) {
  const { addNotification } = useNotifications();
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!title.trim() || !content.trim()) {
      addNotification("error", "Title and content required.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await authFetch("/api/articles", {
        method: "POST",
        body: JSON.stringify({ title: title.trim(), content: content.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        addNotification("error", data.error || "Failed to create article.");
        setSubmitting(false);
        return;
      }
      addNotification("success", "Article published.");
      setTitle("");
      setContent("");

      // Reload articles list (fetch fresh)
      const listRes = await authFetch("/api/articles");
      const listData = await listRes.json();
      onSuccess(listData || []);
    } catch (e) {
      console.error(e);
      addNotification("error", "Failed to create article.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem" }}>
      <input
        type="text"
        placeholder="Article title"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        disabled={submitting}
        style={{
          width: "100%",
          padding: "0.5rem 0.75rem",
          borderRadius: "0.5rem",
          border: "1px solid #4b5563",
          background: "var(--bg-main)",
          color: "#e5e7eb",
          fontSize: 14,
        }}
      />
      <textarea
        placeholder="Write your article content here..."
        value={content}
        onChange={(e) => setContent(e.target.value)}
        disabled={submitting}
        rows={4}
        style={{
          width: "100%",
          padding: "0.5rem 0.75rem",
          borderRadius: "0.5rem",
          border: "1px solid #4b5563",
          background: "var(--bg-main)",
          color: "#e5e7eb",
          fontSize: 14,
          resize: "vertical",
        }}
      />
      <div style={{ display: "flex", justifyContent: "flex-end" }}>
        <button
          onClick={handleSubmit}
          disabled={submitting}
          style={{
            padding: "0.45rem 0.9rem",
            borderRadius: "999px",
            border: "none",
            background:
              "linear-gradient(135deg, var(--accent-1), var(--accent-2))",
            color: "var(--bg-main)",
            fontSize: 13,
            fontWeight: 600,
            cursor: submitting ? "default" : "pointer",
            opacity: submitting ? 0.7 : 1,
          }}
        >
          {submitting ? "Publishing…" : "Publish"}
        </button>
      </div>
    </div>
  );
}

export default function ArticlesPage() {
  const router = useRouter();
  const { addNotification } = useNotifications();
  const [articles, setArticles] = useState<Article[]>([]);
  const [username, setUsername] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  const [editingSlug, setEditingSlug] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editContent, setEditContent] = useState("");

  useEffect(() => {
    const load = async () => {
      const meRes = await fetch("/api/auth/me");
      const meData = await meRes.json();
      if (!meData.user) {
        router.push("/auth");
        return;
      }
      setUsername(meData.user.username ?? meData.user.email ?? null);
      setIsAdmin(meData.user.is_admin ?? false);

      const res = await fetch("/api/articles");
      if (!res.ok) {
        const data = await res.json();
        setError(data.error || "Failed to load articles.");
        addNotification("error", "Failed to load articles.");
      } else {
        const data = await res.json();
        setArticles(data || []);
      }
      setLoading(false);
    };

    load();
  }, [addNotification, router]);

  useEffect(() => {
    const check = () => {
      if (typeof window === "undefined") return;
      setIsMobile(window.innerWidth < 768);
    };
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  const handleLogout = async () => {
    try {
      const res = await fetch("/api/auth/logout", { method: "POST" });
      if (!res.ok) {
        addNotification("error", "Failed to log out.");
        return;
      }
      addNotification("success", "Logged out.");
      router.push("/");
    } catch {
      addNotification("error", "Failed to log out.");
    }
  };

  const startEditing = async (slug: string) => {
    const article = articles.find((a) => a.slug === slug);
    if (!article) return;
    try {
      const res = await fetch(`/api/articles/${slug}`);
      const data = await res.json();
      if (!res.ok || !data.article) {
        addNotification("error", data.error || "Failed to load article for editing.");
        return;
      }
      setEditingSlug(slug);
      setEditTitle(data.article.title);
      setEditContent(data.article.content);
    } catch (e) {
      console.error(e);
      addNotification("error", "Failed to load article for editing.");
    }
  };

  const cancelEditing = () => {
    setEditingSlug(null);
    setEditTitle("");
    setEditContent("");
  };

  const saveEdit = async () => {
    if (!editingSlug) return;
    if (!editTitle.trim() || !editContent.trim()) {
      addNotification("error", "Title and content are required.");
      return;
    }
    try {
      const res = await authFetch(`/api/articles/${editingSlug}/manage`, {
        method: "PUT",
        body: JSON.stringify({
          title: editTitle.trim(),
          content: editContent.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        addNotification("error", data.error || "Failed to update article.");
        return;
      }
      addNotification("success", "Article updated.");

      const listRes = await fetch("/api/articles");
      const listData = await listRes.json();
      setArticles(listData || []);

      cancelEditing();
    } catch (e) {
      console.error(e);
      addNotification("error", "Failed to update article.");
    }
  };

  const deleteArticle = async (slug: string) => {
    const article = articles.find((a) => a.slug === slug);
    if (!article) return;
    if (!window.confirm(`Delete article "${article.title}"? This cannot be undone.`)) {
      return;
    }
    try {
      const res = await authFetch(`/api/articles/${slug}/manage`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        addNotification("error", data.error || "Failed to delete article.");
        return;
      }
      addNotification("success", "Article deleted.");
      setArticles((prev) => prev.filter((a) => a.slug !== slug));
      if (editingSlug === slug) {
        cancelEditing();
      }
    } catch (e) {
      console.error(e);
      addNotification("error", "Failed to delete article.");
    }
  };

  return (
    <main
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        background: "var(--bg-main)",
        color: "#e5e7eb",
        fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
      }}
    >
      {/* Top navigation */}
      <header
        style={{
          borderBottom: "1px solid rgba(31,41,55,0.9)",
          padding: isMobile ? "0.75rem 1rem" : "0.75rem 1.75rem",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          background:
            "linear-gradient(to right, rgba(15,23,42,0.97), var(--bg-main))",
          position: "sticky",
          top: 0,
          zIndex: 20,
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
            Articles
          </span>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
          {isMobile && (
            <button
              onClick={() => setSidebarOpen((v) => !v)}
              style={{
                padding: "0.4rem 0.7rem",
                borderRadius: "999px",
                border: "1px solid rgba(75,85,99,0.9)",
                background: "transparent",
                color: "#e5e7eb",
                cursor: "pointer",
                fontSize: 13,
              }}
            >
              {sidebarOpen ? "Close" : "Menu"}
            </button>
          )}
          <span style={{ fontSize: 13, color: "#9ca3af" }}>
            {username ?? "Checking session..."}
          </span>
          <button
            onClick={handleLogout}
            style={{
              padding: "0.4rem 0.9rem",
              borderRadius: "999px",
              border: "none",
              background: "linear-gradient(135deg, #f97316, #ef4444)",
              color: "#020617",
              fontWeight: 600,
              cursor: "pointer",
              fontSize: 13,
            }}
          >
            Log out
          </button>
        </div>
      </header>

      {/* Main layout: sidebar + content */}
      <div
        style={{
          display: "flex",
          flex: 1,
          minHeight: 0,
          position: "relative",
        }}
      >
        {/* Sidebar desktop inline */}
        {!isMobile && (
          <aside
            style={{
              width: 220,
              borderRight: "1px solid rgba(31,41,55,0.9)",
              padding: "1.25rem 1rem",
              background:
                "radial-gradient(circle at top, rgba(15,23,42,0.98), var(--bg-main))",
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
              <span>Articles</span>
              <span style={{ fontSize: 10, color: "#9ca3af" }}>Feed</span>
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
          </nav>
        </aside>
        )}

        {/* Mobile sidebar overlay */}
        {isMobile && sidebarOpen && (
          <div
            style={{
              position: "fixed",
              inset: 0,
              zIndex: 40,
              background: "rgba(15,23,42,0.9)",
            }}
            onClick={() => setSidebarOpen(false)}
          >
            <aside
              style={{
                width: "80%",
                maxWidth: 260,
                height: "100%",
                borderRight: "1px solid rgba(31,41,55,0.9)",
                padding: "1.25rem 1rem",
                background:
                  "radial-gradient(circle at top, rgba(15,23,42,0.98), var(--bg-main))",
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <nav
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "0.35rem",
                  fontSize: 14,
                }}
              >
                <button
                  onClick={() => {
                    setSidebarOpen(false);
                    router.push("/dashboard");
                  }}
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
                  onClick={() => {
                    setSidebarOpen(false);
                    router.push("/dashboard/articles");
                  }}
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
                  <span>Articles</span>
                  <span style={{ fontSize: 10, color: "#9ca3af" }}>Now</span>
                </button>

                <button
                  onClick={() => {
                    setSidebarOpen(false);
                    router.push("/dashboard/notifications");
                  }}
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
                  Notifications
                </button>

                <button
                  onClick={() => {
                    setSidebarOpen(false);
                    router.push("/dashboard/profile");
                  }}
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
              </nav>
            </aside>
          </div>
        )}

        {/* Content area */}
        <section
          style={{
            flex: 1,
            padding: isMobile ? "1rem 1rem 1.5rem" : "1.5rem 2rem",
            overflowY: "auto",
            background:
              "radial-gradient(circle at top left, rgba(30,64,175,0.15), transparent 55%), var(--bg-main)",
          }}
        >
          <div style={{ marginBottom: "1.25rem" }}>
            <h1
              style={{
                fontSize: "1.7rem",
                fontWeight: 700,
                marginBottom: "0.25rem",
              }}
            >
              Articles feed
            </h1>
            <p style={{ fontSize: 14, color: "#9ca3af" }}>
              All your pieces in reverse chronological order. Click to open an
              article.
            </p>
          </div>

          {/* Simple article editor (title + content) - Admin only */}
          {isAdmin && (
            <div
              style={{
                marginBottom: "1.5rem",
                padding: "1rem 1.1rem",
                borderRadius: "0.9rem",
                border: "1px solid rgba(55,65,81,0.9)",
                background: "var(--bg-card)",
              }}
            >
              <h2
                style={{
                  fontSize: "1rem",
                  fontWeight: 600,
                  marginBottom: "0.5rem",
                }}
              >
                Publish a new article
              </h2>
              <ArticleEditor onSuccess={setArticles} />
            </div>
          )}

          {loading && (
            <p style={{ fontSize: 14, color: "#9ca3af" }}>
              Loading articles…
            </p>
          )}

          {error && !loading && (
            <div
              style={{
                marginBottom: "1rem",
                padding: "0.75rem 1rem",
                borderRadius: "0.75rem",
                background: "rgba(127,29,29,0.2)",
                border: "1px solid rgba(239,68,68,0.7)",
                color: "#fecaca",
                fontSize: 13,
              }}
            >
              {error}
            </div>
          )}

          {!loading && articles.length === 0 && !error && (
            <div
              style={{
                padding: "1rem 1.1rem",
                borderRadius: "0.9rem",
                border: "1px dashed rgba(55,65,81,0.9)",
                background: "rgba(15,23,42,0.96)",
                fontSize: 14,
                color: "#9ca3af",
              }}
            >
              No articles yet. Once you start adding content, it will show up
              here as a chronological feed.
            </div>
          )}

          {isAdmin && editingSlug && (
            <div
              style={{
                marginBottom: "1.5rem",
                padding: "1rem 1.1rem",
                borderRadius: "0.9rem",
                border: "1px solid rgba(55,65,81,0.9)",
                background: "var(--bg-card)",
              }}
            >
              <h2
                style={{
                  fontSize: "1rem",
                  fontWeight: 600,
                  marginBottom: "0.5rem",
                }}
              >
                Edit article
              </h2>
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "0.6rem",
                }}
              >
                <input
                  type="text"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  placeholder="Title"
                  style={{
                    width: "100%",
                    padding: "0.5rem 0.75rem",
                    borderRadius: "0.5rem",
                    border: "1px solid #4b5563",
                    background: "var(--bg-main)",
                    color: "#e5e7eb",
                    fontSize: 14,
                  }}
                />
                <textarea
                  value={editContent}
                  onChange={(e) => setEditContent(e.target.value)}
                  placeholder="Article content"
                  rows={5}
                  style={{
                    width: "100%",
                    padding: "0.5rem 0.75rem",
                    borderRadius: "0.5rem",
                    border: "1px solid #4b5563",
                    background: "var(--bg-main)",
                    color: "#e5e7eb",
                    fontSize: 14,
                    resize: "vertical",
                  }}
                />
                <div
                  style={{
                    display: "flex",
                    justifyContent: "flex-end",
                    gap: "0.5rem",
                  }}
                >
                  <button
                    type="button"
                    onClick={cancelEditing}
                    style={{
                      padding: "0.4rem 0.9rem",
                      borderRadius: "999px",
                      border: "1px solid #4b5563",
                      background: "transparent",
                      color: "#e5e7eb",
                      fontSize: 13,
                      cursor: "pointer",
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={saveEdit}
                    style={{
                      padding: "0.4rem 0.9rem",
                      borderRadius: "999px",
                      border: "none",
                      background:
                        "linear-gradient(135deg, var(--accent-1), var(--accent-2))",
                      color: "var(--bg-main)",
                      fontSize: 13,
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    Save changes
                  </button>
                </div>
              </div>
            </div>
          )}

          {!loading && articles.length > 0 && (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "0.9rem",
                marginTop: "0.5rem",
              }}
            >
              {articles.map((a, index) => (
                <article
                  key={a.id}
                  style={{
                    borderRadius: "1rem",
                    border:
                      index === 0
                        ? "1px solid rgba(59,130,246,0.6)"
                        : "1px solid rgba(55,65,81,0.9)",
                    background:
                      index === 0
                        ? "linear-gradient(135deg, rgba(15,23,42,0.97), rgba(17,24,39,0.98))"
                        : "rgba(15,23,42,0.97)",
                    padding: "0.9rem 1rem",
                    display: "flex",
                    flexDirection: "column",
                    gap: "0.25rem",
                    cursor: "pointer",
                    boxShadow:
                      index === 0
                        ? "0 16px 30px rgba(15,23,42,0.85)"
                        : "none",
                  }}
                  onClick={() => router.push(`/articles/${a.slug}`)}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "flex-start",
                      justifyContent: "space-between",
                      gap: "0.75rem",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "0.5rem",
                      }}
                    >
                      {a.author_avatar_url && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={a.author_avatar_url}
                          alt={a.author_name || "Author"}
                          style={{
                            width: 28,
                            height: 28,
                            borderRadius: "999px",
                            objectFit: "cover",
                            border: "1px solid rgba(55,65,81,0.9)",
                          }}
                        />
                      )}
                      <div>
                        <h2
                          style={{
                            fontSize: "1rem",
                            fontWeight: 600,
                            margin: 0,
                          }}
                        >
                          {a.title}
                        </h2>
                        <span
                          style={{
                            fontSize: 12,
                            color: "#9ca3af",
                          }}
                        >
                          by {a.author_name || "System"}
                        </span>
                      </div>
                    </div>
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "flex-end",
                        gap: "0.25rem",
                      }}
                    >
                      <span
                        style={{
                          fontSize: 12,
                          color: "#64748b",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {a.views} views
                      </span>
                      {isAdmin && (
                        <div
                          style={{
                            display: "flex",
                            gap: "0.25rem",
                          }}
                        >
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              startEditing(a.slug);
                            }}
                            style={{
                              padding: "0.2rem 0.45rem",
                              borderRadius: "999px",
                              border: "1px solid #4b5563",
                              background: "transparent",
                              color: "#e5e7eb",
                              fontSize: 11,
                              cursor: "pointer",
                            }}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              deleteArticle(a.slug);
                            }}
                            style={{
                              padding: "0.2rem 0.45rem",
                              borderRadius: "999px",
                              border: "1px solid rgba(239,68,68,0.6)",
                              background: "transparent",
                              color: "#fca5a5",
                              fontSize: 11,
                              cursor: "pointer",
                            }}
                          >
                            Delete
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
