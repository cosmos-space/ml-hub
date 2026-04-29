import { NextRequest, NextResponse } from "next/server";
import db from "@/lib/db";
import crypto from "crypto";
import { getUserFromTokenOrSession } from "@/lib/auth";

interface Comment {
  id: string;
  article_id: string;
  user_id?: string;
  parent_id?: string | null;
  author: string;
  body: string;
  likes: number;
  created_at: string;
  edited_at?: string | null;
  deleted_by_user?: number;
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    
    // First get the article ID from the slug
    const article = db.prepare("SELECT id FROM articles WHERE slug = ?").get(slug) as { id: string } | undefined;
    
    if (!article) {
      return NextResponse.json({ error: "Article not found" }, { status: 404 });
    }
    
    // Get comments for this article
    const comments = db.prepare(`
      SELECT id, article_id, user_id, parent_id, author, body, likes, created_at, edited_at, deleted_by_user 
      FROM comments 
      WHERE article_id = ? 
      ORDER BY created_at DESC
    `).all(article.id) as Comment[];
    
    return NextResponse.json(comments);
  } catch (error) {
    console.error("Error fetching comments:", error);
    return NextResponse.json({ error: "Failed to fetch comments" }, { status: 500 });
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const { author, body, parentId } = await req.json();

    if (!body?.trim()) {
      return NextResponse.json(
        { error: "Comment body is required" },
        { status: 400 }
      );
    }

    // Get user if logged in (for ownership & notifications)
    const user = await getUserFromTokenOrSession(req);

    // Get article
    const article = db
      .prepare("SELECT id, author_id FROM articles WHERE slug = ?")
      .get(slug) as { id: string; author_id?: string } | undefined;

    if (!article) {
      return NextResponse.json(
        { error: "Article not found" },
        { status: 404 }
      );
    }

    const commentId = crypto.randomUUID();
    const createdAt = new Date().toISOString();
    const authorName =
      author?.trim() ||
      (user?.username || user?.email) ||
      "Anonymous";

    // Insert comment
    const result = db
      .prepare(
        `
      INSERT INTO comments (id, article_id, user_id, parent_id, author, body, likes, created_at) 
      VALUES (?, ?, ?, ?, ?, ?, 0, ?)
    `
      )
      .run(
        commentId,
        article.id,
        user?.id || null,
        parentId || null,
        authorName,
        body.trim(),
        createdAt
      );

    const comment = db
      .prepare(
        `SELECT id, article_id, user_id, parent_id, author, body, likes, created_at, edited_at, deleted_by_user 
         FROM comments 
         WHERE rowid = ?`
      )
      .get(result.lastInsertRowid) as Comment;

    // If this is a reply, notify original comment author
    if (parentId) {
      const parent = db
        .prepare(
          "SELECT id, user_id, author, article_id FROM comments WHERE id = ?"
        )
        .get(parentId) as
        | { id: string; user_id?: string; author: string; article_id: string }
        | undefined;

      if (parent && parent.user_id && user && parent.user_id !== user.id) {
        const notificationId = crypto.randomUUID();
        const notificationCreatedAt = new Date().toISOString();
        db.prepare(`
          INSERT INTO notifications (id, user_id, type, title, message, article_id, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?)
        `).run(
          notificationId,
          parent.user_id,
          "comment_reply",
          "New reply to your comment",
          `${authorName} replied to your comment.`,
          article.id,
          notificationCreatedAt
        );
      }
    }

    return NextResponse.json(comment, { status: 201 });
  } catch (error) {
    console.error("Error creating comment:", error);
    return NextResponse.json(
      { error: "Failed to create comment" },
      { status: 500 }
    );
  }
}
