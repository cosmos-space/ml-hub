import { NextResponse } from "next/server";
import db from "@/lib/db";
import crypto from "crypto";
import { getUserFromSession } from "@/lib/auth";

export async function GET() {
  const rows = db
    .prepare("SELECT id, title, slug, views, created_at FROM articles ORDER BY created_at DESC")
    .all();
  return NextResponse.json(rows);
}

// Optional: endpoint to create new articles
export async function POST(request: Request) {
  const user = await getUserFromSession();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { title, content } = await request.json();
  if (!title || !content) {
    return NextResponse.json({ error: "Title and content required" }, { status: 400 });
  }

  const id = crypto.randomUUID();
  // rudimentary slug
  const slugBase = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const slug = slugBase + "-" + id.slice(0, 6);
  const created_at = new Date().toISOString();

  db.prepare(
    "INSERT INTO articles (id, title, slug, content, views, created_at) VALUES (?, ?, ?, ?, 0, ?)"
  ).run(id, title, slug, content, created_at);

  // Create notifications for all users about the new article
  const allUsers = db.prepare("SELECT id FROM users").all() as { id: string }[];
  const notificationId = crypto.randomUUID();
  const notificationCreatedAt = new Date().toISOString();
  
  for (const otherUser of allUsers) {
    if (otherUser.id === user.id) continue; // Don't notify the author themselves
    
    db.prepare(`
      INSERT INTO notifications (id, user_id, type, title, message, article_id, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      notificationId + "-" + otherUser.id,
      otherUser.id,
      "new_article",
      "New Article Published",
      `"${title}" is now available to read`,
      id,
      notificationCreatedAt
    );
  }

  return NextResponse.json({ id, title, slug, content, views: 0, created_at });
}
