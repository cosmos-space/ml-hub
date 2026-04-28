import { NextResponse } from "next/server";
import { createUser, findUserByEmail, createSession, createJWTToken } from "@/lib/auth";
import { cookies } from "next/headers";
import db from "@/lib/db";
import crypto from "crypto";

export async function POST(request: Request) {
  const { username, email, password } = await request.json();

  if (!username || !email || !password) {
    return NextResponse.json(
      { error: "Username, email and password are required" },
      { status: 400 }
    );
  }

  const existingEmail = findUserByEmail(email);
  if (existingEmail) {
    return NextResponse.json({ error: "Email already registered" }, { status: 400 });
  }

  const existingUsername = db
    .prepare("SELECT 1 FROM users WHERE username = ?")
    .get(username);
  if (existingUsername) {
    return NextResponse.json({ error: "Username is already taken" }, { status: 400 });
  }

  const user = createUser(username, email, password);
  const sessionId = createSession(user.id);
  const token = createJWTToken(user);

  // Create welcome notification for new user
  const welcomeNotificationId = crypto.randomUUID();
  const createdAt = new Date().toISOString();
  
  db.prepare(`
    INSERT INTO notifications (id, user_id, type, title, message, created_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(
    welcomeNotificationId,
    user.id,
    "welcome",
    "Welcome to ML Hub!",
    `Welcome ${username}! Start exploring machine learning articles and share your knowledge with the community.`,
    createdAt
  );

  const cookieStore = await cookies();
  const res = NextResponse.json({
    user: { id: user.id, username: user.username, email: user.email },
    token: token,
  });
  
  // Set both cookie (for local) and token (for tunnel)
  cookieStore.set("session_id", sessionId, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
  });
  
  cookieStore.set("auth_token", token, {
    httpOnly: false, // Allow JavaScript to access for tunnel
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
  });
  
  return res;
}
