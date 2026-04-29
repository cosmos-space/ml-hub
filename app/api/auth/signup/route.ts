import { NextResponse } from "next/server";
import { createUser, findUserByEmail } from "@/lib/auth";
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

  // Username: 3–32 chars, letters, numbers, underscore only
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

  // Password: at least 6 characters
  if (typeof password !== "string" || password.length < 6) {
    return NextResponse.json(
      { error: "Password must be at least 6 characters long." },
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

  // Look up verification token + expiry for email
  const row = db
    .prepare(
      "SELECT email_verification_token, email_verification_expires_at FROM users WHERE id = ?"
    )
    .get(user.id) as
    | { email_verification_token: string; email_verification_expires_at?: string }
    | undefined;

  const verificationToken = row?.email_verification_token;
  const baseUrl = process.env.BASE_URL || "http://localhost:3000";
  if (verificationToken) {
    const verifyUrl = `${baseUrl}/auth/verify?token=${encodeURIComponent(
      verificationToken
    )}`;
    const html = `
      <h1>Welcome to ML Hub</h1>
      <p>Hi ${username}, please verify your email by clicking the link below:</p>
      <p><a href="${verifyUrl}">Verify your email</a></p>
      <p>This link will expire in 5 minutes. If it expires, you can log in and request a new verification email.</p>
    `;
    // fire-and-forget
    import("@/lib/email").then(({ sendEmail }) =>
      sendEmail(email, "Verify your ML Hub email", html)
    );
  }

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

  // Do NOT log in yet; user must verify email first
  return NextResponse.json({
    user: { id: user.id, username: user.username, email: user.email },
    message:
      "Sign-up successful. Please check your email and verify your address within 5 minutes.",
  });
}
