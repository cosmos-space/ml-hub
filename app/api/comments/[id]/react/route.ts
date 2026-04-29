import { NextRequest, NextResponse } from "next/server";
import db from "@/lib/db";
import { getUserFromTokenOrSession } from "@/lib/auth";
import crypto from "crypto";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getUserFromTokenOrSession(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;

    const comment = db
      .prepare(
        "SELECT id, user_id, article_id, likes, author FROM comments WHERE id = ?"
      )
      .get(id) as
      | {
          id: string;
          user_id?: string;
          article_id: string;
          likes: number;
          author: string;
        }
      | undefined;

    if (!comment) {
      return NextResponse.json({ error: "Comment not found" }, { status: 404 });
    }

    // Check existing reaction
    const existing = db
      .prepare(
        "SELECT id FROM comment_reactions WHERE user_id = ? AND comment_id = ?"
      )
      .get(user.id, comment.id) as { id: string } | undefined;

    const now = new Date().toISOString();

    if (!existing) {
      // Like
      db.prepare(
        "INSERT INTO comment_reactions (id, user_id, comment_id, type, created_at) VALUES (?, ?, ?, 'like', ?)"
      ).run(crypto.randomUUID(), user.id, comment.id, now);

      db.prepare("UPDATE comments SET likes = likes + 1 WHERE id = ?").run(
        comment.id
      );

      // Notify comment author (if different user)
      if (comment.user_id && comment.user_id !== user.id) {
        const notificationId = crypto.randomUUID();
        db.prepare(`
          INSERT INTO notifications (id, user_id, type, title, message, article_id, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?)
        `).run(
          notificationId,
          comment.user_id,
          "comment_reaction",
          "Your comment got a like",
          `${user.username || "Someone"} liked your comment.`,
          comment.article_id,
          now
        );
      }
    } else {
      // Unlike (remove reaction)
      db.prepare(
        "DELETE FROM comment_reactions WHERE id = ?"
      ).run(existing.id);
      db.prepare("UPDATE comments SET likes = MAX(likes - 1, 0) WHERE id = ?").run(
        comment.id
      );
    }

    const updated = db
      .prepare("SELECT likes FROM comments WHERE id = ?")
      .get(comment.id) as { likes: number };

    return NextResponse.json({ likes: updated.likes });
  } catch (error) {
    console.error("Error reacting to comment:", error);
    return NextResponse.json(
      { error: "Failed to react to comment" },
      { status: 500 }
    );
  }
}
