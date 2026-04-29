import { NextResponse } from "next/server";
import db from "@/lib/db";
import crypto from "crypto";
import { sendEmail } from "@/lib/email";

export async function POST(request: Request) {
  const { email } = await request.json();

  if (!email) {
    return NextResponse.json(
      { error: "Email is required" },
      { status: 400 }
    );
  }

  const user = db
    .prepare(
      "SELECT id, username, email_verified FROM users WHERE email = ?"
    )
    .get(email) as
    | { id: string; username: string; email_verified: number }
    | undefined;

  if (!user) {
    // Do not reveal whether email exists; generic message
    return NextResponse.json({
      success: true,
      message:
        "If an account exists with that email and is not yet verified, a new verification email has been sent.",
    });
  }

  if (user.email_verified === 1) {
    return NextResponse.json({
      success: true,
      message: "This email is already verified. You can log in.",
    });
  }

  // Generate new token and expiry (5 minutes)
  const token = crypto.randomUUID();
  const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();

  db.prepare(
    "UPDATE users SET email_verification_token = ?, email_verification_expires_at = ? WHERE id = ?"
  ).run(token, expiresAt, user.id);

  const baseUrl = process.env.BASE_URL || "http://localhost:3000";
  const verifyUrl = `${baseUrl}/auth/verify?token=${encodeURIComponent(
    token
  )}`;

  const html = `
    <h1>Verify your ML Hub email</h1>
    <p>Hi ${user.username || email}, here is your new verification link:</p>
    <p><a href="${verifyUrl}">Verify your email</a></p>
    <p>This link will expire in 5 minutes.</p>
  `;

  try {
    await sendEmail(
      email,
      "Verify your ML Hub email (resend)",
      html
    );
  } catch (err) {
    console.error("Failed to resend verification email:", err);
    // Still respond success so we don't leak details to attacker
  }

  return NextResponse.json({
    success: true,
    message:
      "If an account exists with that email and is not yet verified, a new verification email has been sent.",
  });
}
