import { NextResponse } from "next/server";
import { getUserFromTokenOrSession } from "@/lib/auth";
import db from "@/lib/db";

export async function GET(req: Request) {
  const user = await getUserFromTokenOrSession(req);
  if (!user) {
    return NextResponse.json({ user: null }, { status: 200 });
  }
  
  // Include is_admin field
  const dbUser = db
    .prepare("SELECT is_admin FROM users WHERE id = ?")
    .get(user.id) as { is_admin: number } | undefined;
    
  const userWithAdmin = {
    ...user,
    is_admin: dbUser?.is_admin === 1
  };
  
  return NextResponse.json({ user: userWithAdmin });
}
