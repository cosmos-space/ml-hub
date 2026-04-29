import { NextRequest, NextResponse } from "next/server";
import db from "@/lib/db";
import { getUserFromTokenOrSession } from "@/lib/auth";
import crypto from "crypto";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const { type } = (await req.json()) as { type: "like" | "dislike" };

    if (type !== "like" && type !== "dislike") {
      return NextResponse.json({ error: "Invalid reaction type" }, { status: 400 });
    }

    const user = await getUserFromTokenOrSession(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const article = db
      .prepare(
        "SELECT id FROM articles WHERE slug = ?"
      )
      .get(slug) as { id: string } | undefined;

    if (!article) {
      return NextResponse.json({ error: "Article not found" }, { status: 404 });
    }

    const existing = db
      .prepare(
        "SELECT id, type FROM article_reactions WHERE user_id = ? AND article_id = ?"
      )
      .get(user.id, article.id) as { id: string; type: "like" | "dislike" } | undefined;

    const now = new Date().toISOString();

    if (!existing) {
      // First time reaction: insert
      db.prepare(
        "INSERT INTO article_reactions (id, user_id, article_id, type, created_at) VALUES (?, ?, ?, ?, ?)"
      ).run(crypto.randomUUID(), user.id, article.id, type, now);
    } else if (existing.type === type) {
      // Same reaction again: remove (toggle off)
      db.prepare(
        "DELETE FROM article_reactions WHERE id = ?"
      ).run(existing.id);
    } else {
      // Switch reaction (like -> dislike or vice versa)
      db.prepare(
        "UPDATE article_reactions SET type = ?, created_at = ? WHERE id = ?"
      ).run(type, now, existing.id);
    }

    // Recalculate likes/dislikes from reactions table
    const counts = db
      .prepare(
        `SELECT 
           SUM(CASE WHEN type = 'like' THEN 1 ELSE 0 END) AS likes,
           SUM(CASE WHEN type = 'dislike' THEN 1 ELSE 0 END) AS dislikes
         FROM article_reactions
         WHERE article_id = ?`
      )
      .get(article.id) as { likes: number | null; dislikes: number | null };

    const likes = counts.likes || 0;
    const dislikes = counts.dislikes || 0;

    db.prepare("UPDATE articles SET likes = ?, dislikes = ? WHERE id = ?").run(
      likes,
      dislikes,
      article.id
    );

    return NextResponse.json({ likes, dislikes });
  } catch (error) {
    console.error("Error updating article reaction:", error);
    return NextResponse.json({ error: "Failed to update reaction" }, { status: 500 });
  }
}
