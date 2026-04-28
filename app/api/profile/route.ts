import { NextResponse } from "next/server";
import db from "@/lib/db";
import { getUserFromSession } from "@/lib/auth";

export async function GET() {
  const user = await getUserFromSession();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const row = db
    .prepare("SELECT bio FROM profiles WHERE id = ?")
    .get(user.id) as { bio: string } | undefined;

  if (!row) {
    return NextResponse.json({ bio: "" });
  }
  return NextResponse.json(row);
}

export async function POST(request: Request) {
  const user = await getUserFromSession();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { bio } = await request.json();
  const updated_at = new Date().toISOString();

  db.prepare(
    "INSERT INTO profiles (id, bio, updated_at) VALUES (?, ?, ?) " +
      "ON CONFLICT(id) DO UPDATE SET bio = excluded.bio, updated_at = excluded.updated_at"
  ).run(user.id, bio || "", updated_at);

  return NextResponse.json({ bio, updated_at });
}
