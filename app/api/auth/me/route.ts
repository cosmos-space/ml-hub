import { NextResponse } from "next/server";
import { getUserFromTokenOrSession } from "@/lib/auth";

export async function GET(req: Request) {
  const user = await getUserFromTokenOrSession(req);
  if (!user) {
    return NextResponse.json({ user: null }, { status: 200 });
  }
  // user includes id, username, email
  return NextResponse.json({ user });
}
