import { NextResponse } from "next/server";
import { deleteSession } from "@/lib/auth";
import { cookies } from "next/headers";
import { getUserFromTokenOrSession } from "@/lib/auth";

export async function POST(request: Request) {
  const user = await getUserFromTokenOrSession(request);
  await deleteSession();
  const res = NextResponse.json({ success: true });
  (await cookies()).set("session_id", "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: new Date(0),
  });
  return res;
}
