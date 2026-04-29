import { NextResponse } from "next/server";
import db from "@/lib/db";
import crypto from "crypto";
import { getUserFromTokenOrSession } from "@/lib/auth";
import { sendEmail } from "@/lib/email";

export async function GET() {
  const rows = db
    .prepare(`SELECT 
       a.id, 
       a.title, 
       a.slug, 
       a.views, 
       a.created_at,
       u.username AS author_name,
       p.avatar_url AS author_avatar_url
     FROM articles a
     LEFT JOIN users u ON a.author_id = u.id
     LEFT JOIN profiles p ON p.id = u.id
     ORDER BY a.created_at DESC`)
    .all();
  return NextResponse.json(rows);
}

// Optional: endpoint to create new articles
export async function POST(request: Request) {
  const user = await getUserFromTokenOrSession(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const dbUser = db
    .prepare("SELECT is_admin FROM users WHERE id = ?")
    .get(user.id) as { is_admin: number } | undefined;
  if (!dbUser || dbUser.is_admin !== 1) {
    return NextResponse.json({ error: "Admins only" }, { status: 403 });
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
    "INSERT INTO articles (id, title, slug, content, views, likes, dislikes, author_id, created_at) VALUES (?, ?, ?, ?, 0, 0, 0, ?, ?)"
  ).run(id, title, slug, content, user.id, created_at);

  // Create notifications for all users about the new article
  const allUsers =
    db.prepare(
      `SELECT u.id, u.email 
       FROM users u
       LEFT JOIN profiles p ON p.id = u.id
       WHERE COALESCE(p.notify_new_articles, 1) = 1
         AND u.email_verified = 1
         AND u.id != ?`
    ).all(user.id) as { id: string; email: string }[];
  
  const notificationId = crypto.randomUUID();
  const notificationCreatedAt = new Date().toISOString();
  const baseUrl = process.env.BASE_URL || "http://localhost:3000";
  
  for (const otherUser of allUsers) {
    // Internal notification
    db.prepare(`
      INSERT INTO notifications (id, user_id, type, title, message, article_id, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      notificationId + "-" + otherUser.id,
      otherUser.id,
      "new_article",
      "New Article Published",
      `"${title}" is now available to read`,
      slug,  // store slug so /articles/[slug] works
      notificationCreatedAt
    );
    
    // Email notification
    if (otherUser.email) {
      const html = `
        <h1>New article published</h1>
        <p>${user.username || "Admin"} just published "${title}".</p>
        <p><a href="${baseUrl}/articles/${slug}">Read it on ML Hub</a></p>
      `;
      try {
        await sendEmail(otherUser.email, "New article on ML Hub", html);
        console.log(`Email notification sent to ${otherUser.email}`);
      } catch (err) {
        console.error(`Failed to send email notification to ${otherUser.email}:`, err);
      }
    }
  }

  return NextResponse.json({ id, title, slug, content, views: 0, created_at });
}
