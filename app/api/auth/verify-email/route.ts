import { NextRequest, NextResponse } from "next/server";
import db from "@/lib/db";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const token = searchParams.get("token");
  if (!token) {
    return NextResponse.json({ error: "Missing token" }, { status: 400 });
  }

  const user = db
    .prepare(
      "SELECT id, email_verification_expires_at FROM users WHERE email_verification_token = ?"
    )
    .get(token) as
    | { id: string; email_verification_expires_at?: string }
    | undefined;

  if (!user) {
    return NextResponse.json({ error: "Invalid token" }, { status: 400 });
  }

  if (user.email_verification_expires_at) {
    const expiresAt = new Date(user.email_verification_expires_at).getTime();
    if (Date.now() > expiresAt) {
      return NextResponse.json(
        {
          error:
            "Verification link has expired. Please log in and request a new verification email.",
        },
        { status: 400 }
      );
    }
  }

  db.prepare(
    "UPDATE users SET email_verified = 1, email_verification_token = NULL, email_verification_expires_at = NULL WHERE id = ?"
  ).run(user.id);

  return NextResponse.json({ success: true });
}
