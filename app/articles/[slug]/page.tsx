"use client";

import { useEffect, useState, useRef } from "react";
import { useRouter, useParams } from "next/navigation";
import { useNotifications } from "../../NotificationContext";
import { authFetch } from "@/lib/api";

type Article = {
  id: string;
  title: string;
  content: string;
  views: number;
  slug: string;
  likes?: number;
  dislikes?: number;
  author_name?: string;
  author_email?: string;
  author_avatar_url?: string;
};

type Comment = {
  id: string;
  author: string;
  body: string;
  created_at: string;
  parent_id?: string | null;
  likes?: number;
  article_id?: string;
  user_id?: string;
  replies?: Comment[];
};

type CommentBlockProps = {
  comment: Comment;
  level: number;
  onReply: (id: string) => void;
  onLike: (id: string) => void;
};

function CommentBlock({ comment, level, onReply, onLike }: CommentBlockProps) {
  const indent = Math.min(level, 3) * 16;

  return (
    <div
      style={{
        marginLeft: indent,
        padding: "0.6rem 0.75rem",
        borderRadius: "0.9rem",
        background: "var(--bg-card)",
        border: "1px solid rgba(55,65,81,0.9)",
        marginBottom: "0.35rem",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          marginBottom: "0.25rem",
          alignItems: "center",
        }}
      >
        <span
          style={{
            fontSize: 12,
            color: "#9ca3af",
          }}
        >
          {comment.author}
        </span>
        <span
          style={{
            fontSize: 11,
            color: "#6b7280",
          }}
        >
          {new Date(comment.created_at).toLocaleString()}
        </span>
      </div>
      <p
        style={{
          fontSize: 13,
          color: "#e5e7eb",
          whiteSpace: "pre-wrap",
          marginBottom: "0.25rem",
        }}
      >
        {comment.body}
      </p>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "0.75rem",
          fontSize: 12,
          color: "#9ca3af",
        }}
      >
        <button
          onClick={() => onLike(comment.id)}
          style={{
            border: "none",
            background: "transparent",
            color: "#e5e7eb",
            cursor: "pointer",
            fontSize: 12,
            padding: 0,
          }}
        >
          👍 {comment.likes || 0}
        </button>
        <button
          onClick={() => onReply(comment.id)}
          style={{
            border: "none",
            background: "transparent",
            color: "#93c5fd",
            cursor: "pointer",
            fontSize: 12,
            padding: 0,
          }}
        >
          Reply
        </button>
      </div>
      {comment.replies &&
        comment.replies.map((r) => (
          <CommentBlock
            key={r.id}
            comment={r}
            level={level + 1}
            onReply={onReply}
            onLike={onLike}
          />
        ))}
    </div>
  );
}

export default function ArticleDetailPage() {
  const router = useRouter();
  const { addNotification } = useNotifications();
  const params = useParams<{ slug: string }>();
  const slug = params.slug;
  const isMounted = useRef(false);

  const [article, setArticle] = useState<Article | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [comments, setComments] = useState<Comment[]>([]);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [newAuthor, setNewAuthor] = useState("");
  const [newBody, setNewBody] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [replyToId, setReplyToId] = useState<string | null>(null);
  const [replyBody, setReplyBody] = useState("");

  // Track if we've already counted a view for this slug in this browser session
  const hasCountedViewForThisSession = () => {
    if (typeof window === "undefined" || !slug) return true;
    const key = `viewed_article_${slug}`;
    return sessionStorage.getItem(key) === "true";
  };

  const markViewCountedForThisSession = () => {
    if (typeof window === "undefined" || !slug) return;
    const key = `viewed_article_${slug}`;
    sessionStorage.setItem(key, "true");
  };

  useEffect(() => {
    if (!slug) return;

    // Prevent double calls in development
    if (isMounted.current) return;
    isMounted.current = true;

    const initUserName = async () => {
      const userRes = await authFetch("/api/auth/me");
      const userData = await userRes.json();
      const user = userData.user;
      if (!user) return;

      let displayName: string | null = null;

      // prefer username
      if (user.username) {
        displayName = user.username;
      } else if (user.email) {
        displayName = user.email;
      }

      if (displayName) {
        setNewAuthor((prev) => prev || displayName);
      }
    };

    const load = async () => {
      console.log("Loading article:", slug);
      const res = await fetch(`/api/articles/${slug}`);
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to load article.");
        addNotification("error", data.error || "Failed to load article.");
      } else if (data && data.article) {
        setArticle(data.article);
        loadComments(slug);

        // Increment views once per session per article
        if (!hasCountedViewForThisSession()) {
          try {
            const viewRes = await fetch(`/api/articles/${slug}/view`, {
              method: "POST",
            });
            const viewData = await viewRes.json();
            if (viewRes.ok && typeof viewData.views === "number") {
              setArticle((prev) =>
                prev ? { ...prev, views: viewData.views } : prev
              );
            }
          } catch (err) {
            console.error("Failed to increment view:", err);
          } finally {
            markViewCountedForThisSession();
          }
        }
      }
    };

    const loadComments = async (articleId: string) => {
      setCommentsLoading(true);
      try {
        const res = await fetch(`/api/articles/${articleId}/comments`);
        const data = await res.json();
        if (res.ok) {
          const flat = (data || []) as Comment[];
          const byId = new Map<string, Comment>();
          flat.forEach((c) => {
            byId.set(c.id, { ...c, replies: [] });
          });
          const roots: Comment[] = [];
          byId.forEach((c) => {
            if (c.parent_id && byId.has(c.parent_id)) {
              byId.get(c.parent_id)!.replies!.push(c);
            } else {
              roots.push(c);
            }
          });
          setComments(roots);
        }
      } finally {
        setCommentsLoading(false);
      }
    };

    initUserName();
    load();

    return () => {
      isMounted.current = false;
    };
  }, [slug, addNotification]);

  const handleAddComment = async () => {
    if (!article) {
      addNotification("error", "Article not loaded.");
      return;
    }
    if (!newBody.trim()) {
      addNotification("error", "Please write a comment.");
      return;
    }

    const authorToUse = newAuthor.trim() || "Anonymous";

    setSubmitting(true);
    try {
      const res = await fetch(`/api/articles/${slug}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          author: authorToUse,
          body: newBody.trim(),
        }),
      });

      const data = await res.json();
      if (res.status === 401) {
        addNotification("error", data.error || "Please log in to comment.");
        router.push("/auth");
        return;
      }
      if (!res.ok) throw new Error(data.error || "Failed to post comment.");

      // Reload full list rather than patching tree
      await (async () => {
        const res2 = await fetch(`/api/articles/${slug}/comments`);
        const data2 = await res2.json();
        if (res2.ok) {
          const flat = (data2 || []) as Comment[];
          const byId = new Map<string, Comment>();
          flat.forEach((c) => byId.set(c.id, { ...c, replies: [] }));
          const roots: Comment[] = [];
          byId.forEach((c) => {
            if (c.parent_id && byId.has(c.parent_id)) {
              byId.get(c.parent_id)!.replies!.push(c);
            } else {
              roots.push(c);
            }
          });
          setComments(roots);
        }
      })();

      setNewBody("");
      addNotification("success", "Comment posted.");
    } catch (err: unknown) {
      console.error(err);
      const error = err as Error;
      addNotification("error", error.message || "Failed to post comment.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleReply = async (parentId: string) => {
    if (!article) {
      addNotification("error", "Article not loaded.");
      return;
    }
    if (!replyBody.trim()) {
      addNotification("error", "Please write a reply.");
      return;
    }

    const authorToUse = newAuthor.trim() || "Anonymous";

    setSubmitting(true);
    try {
      const res = await fetch(`/api/articles/${slug}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          author: authorToUse,
          body: replyBody.trim(),
          parentId,
        }),
      });

      const data = await res.json();
      if (res.status === 401) {
        addNotification("error", data.error || "Please log in to reply.");
        router.push("/auth");
        return;
      }
      if (!res.ok) throw new Error(data.error || "Failed to post reply.");

      // Reload full list
      const res2 = await fetch(`/api/articles/${slug}/comments`);
      const data2 = await res2.json();
      if (res2.ok) {
        const flat = (data2 || []) as Comment[];
        const byId = new Map<string, Comment>();
        flat.forEach((c) => byId.set(c.id, { ...c, replies: [] }));
        const roots: Comment[] = [];
        byId.forEach((c) => {
          if (c.parent_id && byId.has(c.parent_id)) {
            byId.get(c.parent_id)!.replies!.push(c);
          } else {
            roots.push(c);
          }
        });
        setComments(roots);
      }

      setReplyBody("");
      setReplyToId(null);
      addNotification("success", "Reply posted.");
    } catch (err: unknown) {
      console.error(err);
      const error = err as Error;
      addNotification("error", error.message || "Failed to post reply.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleLikeComment = async (commentId: string) => {
    try {
      const res = await fetch(`/api/comments/${commentId}/react`, {
        method: "POST",
      });
      const data = await res.json();
      if (res.status === 401) {
        addNotification("error", "Please log in to like comments.");
        router.push("/auth");
        return;
      }
      if (!res.ok) {
        addNotification("error", data.error || "Failed to react to comment.");
        return;
      }

      // Update likes locally
      setComments((prev) =>
        prev.map((c) => ({
          ...c,
          replies: c.replies
            ? c.replies.map((r) =>
                r.id === commentId ? { ...r, likes: data.likes } : r
              )
            : [],
          ...(c.id === commentId ? { likes: data.likes } : {}),
        }))
      );
    } catch (err) {
      console.error(err);
      addNotification("error", "Failed to react to comment.");
    }
  };

  if (error) {
    return (
      <main
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#020617",
          color: "#e5e7eb",
        }}
      >
        <p>{error}</p>
      </main>
    );
  }

  if (!article) {
    return (
      <main
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#020617",
          color: "#e5e7eb",
        }}
      >
        <p>Loading article…</p>
      </main>
    );
  }

  const url = typeof window !== "undefined" ? window.location.href : "";
  const encodedUrl = encodeURIComponent(url);
  const encodedTitle = encodeURIComponent(article.title);

  const shareLinks = {
    twitter: `https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedTitle}`,
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
    reddit: `https://www.reddit.com/submit?url=${encodedUrl}&title=${encodedTitle}`,
  };

  const renderedParagraphs = article.content
    ? article.content.split(/\n{2,}/).map((block, idx) => (
        <p
          key={idx}
          style={{
            marginBottom: "1.1rem",
            fontSize: 15,
            lineHeight: 1.7,
            color: "#e5e7eb",
          }}
        >
          {block}
        </p>
      ))
    : null;

  return (
    <main
      style={{
        minHeight: "100vh",
        background:
          "radial-gradient(circle at top, rgba(30,64,175,0.15), transparent 55%), var(--bg-main)",
        color: "#e5e7eb",
        padding: "1.5rem 1rem",
        display: "flex",
        justifyContent: "center",
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: 820,
        }}
      >
        <button
          onClick={() => router.back()}
          style={{
            marginBottom: "1rem",
            padding: "0.4rem 0.9rem",
            borderRadius: "999px",
            border: "1px solid #4b5563",
            background: "transparent",
            color: "#e5e7eb",
            cursor: "pointer",
            fontSize: 13,
          }}
        >
          Back
        </button>

        <article
          style={{
            borderRadius: "1.25rem",
            border: "1px solid rgba(55,65,81,0.9)",
            background: "var(--bg-card)",
            padding: "1.75rem 1.9rem",
            boxShadow: "0 24px 45px rgba(0,0,0,0.7)",
            marginBottom: "1.5rem",
          }}
        >
          <h1
            style={{
              fontSize: "2rem",
              fontWeight: 700,
              marginBottom: "0.5rem",
            }}
          >
            {article.title}
          </h1>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.75rem",
              fontSize: 13,
              color: "#9ca3af",
              marginBottom: "1rem",
            }}
          >
            {article.author_avatar_url && (
              <img
                src={article.author_avatar_url}
                alt={article.author_name || "Author"}
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: "999px",
                  objectFit: "cover",
                  border: "1px solid rgba(55,65,81,0.9)",
                }}
              />
            )}
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ color: "#e5e7eb" }}>
                {article.author_name || article.author_email || "System"}
              </span>
              <span style={{ fontSize: 12, color: "#9ca3af" }}>
                {article.views} views
              </span>
            </div>
          </div>

          <div
            style={{
              marginBottom: "1.25rem",
              display: "flex",
              flexWrap: "wrap",
              gap: "0.5rem",
              alignItems: "center",
            }}
          >
            <span style={{ fontSize: 13, color: "#9ca3af" }}>Share:</span>
            <a
              href={shareLinks.twitter}
              target="_blank"
              rel="noreferrer"
              style={{
                fontSize: 13,
                color: "#38bdf8",
                textDecoration: "underline",
              }}
            >
              Twitter
            </a>
            <a
              href={shareLinks.facebook}
              target="_blank"
              rel="noreferrer"
              style={{
                fontSize: 13,
                color: "#38bdf8",
                textDecoration: "underline",
              }}
            >
              Facebook
            </a>
            <a
              href={shareLinks.reddit}
              target="_blank"
              rel="noreferrer"
              style={{
                fontSize: 13,
                color: "#38bdf8",
                textDecoration: "underline",
              }}
            >
              Reddit
            </a>
          </div>

          {/* Like / Dislike */}
          <div
            style={{
              marginBottom: "1rem",
              display: "flex",
              alignItems: "center",
              gap: "0.75rem",
              fontSize: 13,
              color: "#9ca3af",
            }}
          >
            <button
              onClick={async () => {
                try {
                  const res = await fetch(`/api/articles/${slug}/reaction`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ type: "like" }),
                  });
                  const data = await res.json();
                  if (res.status === 401) {
                    addNotification("error", "Please log in to like articles.");
                    router.push("/auth");
                    return;
                  }
                  if (res.ok) {
                    setArticle((prev) =>
                      prev
                        ? {
                            ...prev,
                            likes: data.likes,
                            dislikes: data.dislikes,
                          }
                        : prev
                    );
                    addNotification("success", "Thanks for your feedback!");
                  } else {
                    addNotification("error", data.error || "Failed to like article.");
                  }
                } catch (err) {
                  console.error(err);
                  addNotification("error", "Failed to like article.");
                }
              }}
              style={{
                padding: "0.3rem 0.7rem",
                borderRadius: "999px",
                border: "1px solid #22c55e",
                background: "transparent",
                color: "#bbf7d0",
                cursor: "pointer",
                fontSize: 13,
              }}
            >
              Like {typeof article.likes === "number" ? `(${article.likes})` : ""}
            </button>
            <button
              onClick={async () => {
                try {
                  const res = await fetch(`/api/articles/${slug}/reaction`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ type: "dislike" }),
                  });
                  const data = await res.json();
                  if (res.status === 401) {
                    addNotification("error", "Please log in to dislike articles.");
                    router.push("/auth");
                    return;
                  }
                  if (res.ok) {
                    setArticle((prev) =>
                      prev
                        ? {
                            ...prev,
                            likes: data.likes,
                            dislikes: data.dislikes,
                          }
                        : prev
                    );
                    addNotification("success", "Thanks for your feedback!");
                  } else {
                    addNotification("error", data.error || "Failed to dislike article.");
                  }
                } catch (err) {
                  console.error(err);
                  addNotification("error", "Failed to dislike article.");
                }
              }}
              style={{
                padding: "0.3rem 0.7rem",
                borderRadius: "999px",
                border: "1px solid #f97316",
                background: "transparent",
                color: "#fed7aa",
                cursor: "pointer",
                fontSize: 13,
              }}
            >
              Dislike {typeof article.dislikes === "number" ? `(${article.dislikes})` : ""}
            </button>
          </div>

          <div>{renderedParagraphs}</div>
        </article>

        {/* Comments section */}
        <section
          style={{
            borderRadius: "1rem",
            border: "1px solid rgba(31,41,55,0.9)",
            background: "var(--bg-card)",
            padding: "1.25rem 1.4rem",
          }}
        >
          <h2
            style={{
              fontSize: "1.1rem",
              fontWeight: 600,
              marginBottom: "0.75rem",
            }}
          >
            Comments
          </h2>

          {/* Add comment form */}
          <div
            style={{
              marginBottom: "1rem",
              paddingBottom: "1rem",
              borderBottom: "1px solid rgba(31,41,55,0.9)",
            }}
          >
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "0.5rem",
              }}
            >
              <textarea
                placeholder="Write a comment..."
                value={newBody}
                onChange={(e) => setNewBody(e.target.value)}
                disabled={submitting}
                rows={3}
                style={{
                  padding: "0.6rem 0.75rem",
                  borderRadius: "0.75rem",
                  border: "1px solid #4b5563",
                  background: "var(--bg-main)",
                  color: "#e5e7eb",
                  fontSize: 13,
                  resize: "vertical",
                }}
              />
              <div style={{ display: "flex", justifyContent: "flex-end" }}>
                <button
                  onClick={handleAddComment}
                  disabled={submitting}
                  style={{
                    padding: "0.45rem 0.9rem",
                    borderRadius: "999px",
                    border: "none",
                    background:
                      "linear-gradient(135deg, var(--accent-1), var(--accent-2))",
                    color: "var(--bg-main)",
                    fontWeight: 600,
                    fontSize: 13,
                    cursor: submitting ? "default" : "pointer",
                    opacity: submitting ? 0.7 : 1,
                  }}
                >
                  {submitting ? "Posting..." : "Post comment"}
                </button>
              </div>
            </div>
          </div>

          {replyToId && (
            <div
              style={{
                marginBottom: "1rem",
                padding: "0.75rem 0.9rem",
                borderRadius: "0.75rem",
                border: "1px dashed rgba(75,85,99,0.9)",
                background: "rgba(15,23,42,0.8)",
              }}
            >
              <p
                style={{
                  fontSize: 12,
                  color: "#9ca3af",
                  marginBottom: "0.4rem",
                }}
              >
                Replying to a comment
              </p>
              <textarea
                placeholder="Write your reply..."
                value={replyBody}
                onChange={(e) => setReplyBody(e.target.value)}
                disabled={submitting}
                rows={2}
                style={{
                  width: "100%",
                  padding: "0.5rem 0.7rem",
                  borderRadius: "0.6rem",
                  border: "1px solid #4b5563",
                  background: "var(--bg-main)",
                  color: "#e5e7eb",
                  fontSize: 13,
                  resize: "vertical",
                  marginBottom: "0.4rem",
                }}
              />
              <div
                style={{
                  display: "flex",
                  justifyContent: "flex-end",
                  gap: "0.4rem",
                }}
              >
                <button
                  type="button"
                  onClick={() => {
                    setReplyToId(null);
                    setReplyBody("");
                  }}
                  style={{
                    padding: "0.35rem 0.8rem",
                    borderRadius: "999px",
                    border: "1px solid #4b5563",
                    background: "transparent",
                    color: "#e5e7eb",
                    fontSize: 12,
                    cursor: "pointer",
                  }}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => replyToId && handleReply(replyToId)}
                  disabled={submitting}
                  style={{
                    padding: "0.4rem 0.9rem",
                    borderRadius: "999px",
                    border: "none",
                    background:
                      "linear-gradient(135deg, var(--accent-1), var(--accent-2))",
                    color: "var(--bg-main)",
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: submitting ? "default" : "pointer",
                    opacity: submitting ? 0.7 : 1,
                  }}
                >
                  {submitting ? "Replying…" : "Reply"}
                </button>
              </div>
            </div>
          )}

          {/* Comments list */}
          {commentsLoading && (
            <p style={{ fontSize: 13, color: "#9ca3af" }}>
              Loading comments…
            </p>
          )}

          {!commentsLoading && comments.length === 0 && (
            <p style={{ fontSize: 13, color: "#9ca3af" }}>
              No comments yet. Be the first to share your thoughts.
            </p>
          )}

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "0.75rem",
            }}
          >
            {comments.map((c) => (
              <CommentBlock
                key={c.id}
                comment={c}
                level={0}
                onReply={(id) => setReplyToId(id)}
                onLike={handleToggleLikeComment}
              />
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
