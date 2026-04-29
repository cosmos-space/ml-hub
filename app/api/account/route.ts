import { NextResponse } from "next/server";
import db from "@/lib/db";
import { getUserFromTokenOrSession } from "@/lib/auth";
import crypto from "crypto";

function hashPassword(password: string): string {
  return crypto.createHash("sha256").update(password).digest("hex");
}

export async function POST(request: Request) {
  const user = await getUserFromTokenOrSession(request);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { username, currentPassword, newPassword } = await request.json();

  if (!username && !newPassword) {
    return NextResponse.json(
      { error: "Nothing to update" },
      { status: 400 }
    );
  }

  // Load full user (with password_hash)
  const row = db
    .prepare(
      "SELECT id, username, email, password_hash FROM users WHERE id = ?"
    )
    .get(user.id) as
    | { id: string; username: string; email: string; password_hash: string }
    | undefined;

  if (!row) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  // Username change with uniqueness check
  if (username && username !== row.username) {
    const usernamePattern = /^[A-Za-z0-9_]{3,32}$/;
    if (!usernamePattern.test(username)) {
      return NextResponse.json(
        {
          error:
            "Username must be 3–32 characters and use only letters, numbers, and underscores.",
        },
        { status: 400 }
      );
    }

    const existing = db
      .prepare("SELECT 1 FROM users WHERE username = ? AND id != ?")
      .get(username, user.id);
    if (existing) {
      return NextResponse.json(
        { error: "Username is already taken" },
        { status: 400 }
      );
    }

    db.prepare("UPDATE users SET username = ? WHERE id = ?").run(
      username,
      user.id
    );
  }

  // Password change
  if (newPassword) {
    if (!currentPassword) {
      return NextResponse.json(
        { error: "Current password required to set a new password" },
        { status: 400 }
      );
    }
    if (newPassword.length < 6) {
      return NextResponse.json(
        { error: "New password must be at least 6 characters" },
        { status: 400 }
      );
    }

    const currentHash = hashPassword(currentPassword);
    if (currentHash !== row.password_hash) {
      return NextResponse.json(
        { error: "Current password is incorrect" },
        { status: 400 }
      );
    }

    const newHash = hashPassword(newPassword);
    db.prepare("UPDATE users SET password_hash = ? WHERE id = ?").run(
      newHash,
      user.id
    );
  }

  return NextResponse.json({ success: true });
}
