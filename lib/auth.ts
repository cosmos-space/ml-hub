import db from "./db";
import { cookies } from "next/headers";
import crypto from "crypto";
import jwt from "jsonwebtoken";

export type User = {
  id: string;
  username: string;
  email: string;
};

function hashPassword(password: string): string {
  return crypto.createHash("sha256").update(password).digest("hex");
}

export function createUser(username: string, email: string, password: string): User {
  const id = crypto.randomUUID();
  const password_hash = hashPassword(password);
  const created_at = new Date().toISOString();
  const email_verification_token = crypto.randomUUID();
  const email_verification_expires_at = new Date(
    Date.now() + 5 * 60 * 1000
  ).toISOString(); // 5 minutes

  const stmt = db.prepare(
    "INSERT INTO users (id, username, email, password_hash, email_verified, email_verification_token, email_verification_expires_at, created_at) VALUES (?, ?, ?, ?, 0, ?, ?, ?)"
  );
  stmt.run(
    id,
    username,
    email,
    password_hash,
    email_verification_token,
    email_verification_expires_at,
    created_at
  );

  return { id, username, email };
}

export function findUserByEmail(email: string): (User & { password_hash: string }) | null {
  const row = db
    .prepare("SELECT id, username, email, password_hash FROM users WHERE email = ?")
    .get(email) as (User & { password_hash: string }) | undefined;
  if (!row) return null;
  return row;
}

export function verifyUser(email: string, password: string): User | null {
  const user = findUserByEmail(email);
  if (!user) return null;
  const hashed = hashPassword(password);
  if (hashed !== user.password_hash) return null;
  return { id: user.id, username: user.username, email: user.email };
}

export function createSession(userId: string): string {
  const id = crypto.randomUUID();
  const created_at = new Date().toISOString();
  db.prepare("INSERT INTO sessions (id, user_id, created_at) VALUES (?, ?, ?)").run(
    id,
    userId,
    created_at
  );
  return id;
}

export function createJWTToken(user: User): string {
  const secret = process.env.JWT_SECRET || crypto.randomBytes(32).toString('hex');
  return jwt.sign(
    { id: user.id, username: user.username, email: user.email },
    secret,
    { expiresIn: '7d' }
  );
}

export function verifyJWTToken(token: string): User | null {
  try {
    const secret = process.env.JWT_SECRET || 'fallback-secret';
    const decoded = jwt.verify(token, secret) as { id: string; username: string; email: string };
    return { id: decoded.id, username: decoded.username, email: decoded.email };
  } catch (error) {
    console.error('JWT verification error:', error);
    return null;
  }
}

export async function getUserFromSession(): Promise<User | null> {
  const cookieStore = await cookies();
  const sessionId = cookieStore.get("session_id")?.value;
  if (!sessionId) return null;

  const row = db
    .prepare(
      "SELECT users.id, users.username, users.email FROM sessions JOIN users ON sessions.user_id = users.id WHERE sessions.id = ?"
    )
    .get(sessionId) as { id: string; username: string; email: string } | undefined;
  if (!row) return null;
  return { id: row.id, username: row.username, email: row.email };
}

export async function deleteSession(): Promise<void> {
  const cookieStore = await cookies();
  const sessionId = cookieStore.get("session_id")?.value;
  if (!sessionId) return;
  db.prepare("DELETE FROM sessions WHERE id = ?").run(sessionId);
}

export async function getUserFromToken(): Promise<User | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get("auth_token")?.value;
  if (!token) return null;
  
  return verifyJWTToken(token);
}

export async function getUserFromAuthHeader(req: Request): Promise<User | null> {
  const authHeader = req.headers.get('Authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  
  const token = authHeader.substring(7); // Remove 'Bearer ' prefix
  return verifyJWTToken(token);
}

export async function getUserFromTokenOrSession(req?: Request): Promise<User | null> {
  // Try Authorization header first (for tunnel compatibility)
  if (req) {
    const headerUser = await getUserFromAuthHeader(req);
    if (headerUser) return headerUser;
  }
  
  // Try JWT token from cookies
  const tokenUser = await getUserFromToken();
  if (tokenUser) return tokenUser;
  
  // Fallback to cookie session (for local development)
  return await getUserFromSession();
}
