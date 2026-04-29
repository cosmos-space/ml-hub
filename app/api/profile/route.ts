import { NextResponse } from "next/server";
import db from "@/lib/db";
import { getUserFromTokenOrSession } from "@/lib/auth";

export async function GET(request: Request) {
  const user = await getUserFromTokenOrSession(request);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const row = db
    .prepare("SELECT bio, theme, avatar_url, notify_new_articles FROM profiles WHERE id = ?")
    .get(user.id) as { bio: string; theme: string; avatar_url?: string; notify_new_articles?: number } | undefined;

  if (!row) {
    return NextResponse.json({ bio: "", theme: "slate_galaxy", avatar_url: null, notify_new_articles: 1 });
  }
  return NextResponse.json({
    bio: row.bio ?? "",
    theme: row.theme ?? "slate_galaxy",
    avatar_url: row.avatar_url ?? null,
    notify_new_articles: row.notify_new_articles ?? 1,
  });
}

export async function POST(request: Request) {
  const user = await getUserFromTokenOrSession(request);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { bio, theme, avatar_url, notify_new_articles } = await request.json();
  const updated_at = new Date().toISOString();

  const themeValue =
    typeof theme === "string" && theme
      ? theme
      : "slate_galaxy";

  db.prepare(
    "INSERT INTO profiles (id, bio, theme, avatar_url, notify_new_articles, updated_at) VALUES (?, ?, ?, ?, ?, ?) " +
      "ON CONFLICT(id) DO UPDATE SET bio = excluded.bio, theme = excluded.theme, avatar_url = excluded.avatar_url, notify_new_articles = excluded.notify_new_articles, updated_at = excluded.updated_at"
  ).run(user.id, bio || "", themeValue, avatar_url || null, notify_new_articles ?? 1, updated_at);

  return NextResponse.json({ bio, theme: themeValue, avatar_url: avatar_url || null, notify_new_articles: notify_new_articles ?? 1, updated_at });
}
