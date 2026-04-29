import { NextResponse } from "next/server";
import { verifyUser, createSession, createJWTToken } from "@/lib/auth";
import { cookies } from "next/headers";
import db from "@/lib/db";

export async function POST(request: Request) {
  const { email, password } = await request.json();

  if (!email || !password) {
    return NextResponse.json({ error: "Email and password required" }, { status: 400 });
  }

  const user = verifyUser(email, password);
  if (!user) {
    return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
  }

  const row = db
    .prepare("SELECT email_verified FROM users WHERE id = ?")
    .get(user.id) as { email_verified: number } | undefined;

  if (!row || row.email_verified !== 1) {
    return NextResponse.json(
      { error: "Please verify your email before logging in." },
      { status: 403 }
    );
  }

  const sessionId = createSession(user.id);
  const token = createJWTToken(user);

  const res = NextResponse.json({ user, token });
  const cookieStore = await cookies();
  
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
