import { NextResponse } from "next/server";
import db from "@/lib/db";

export async function GET() {
  const rows = db
    .prepare(
      "SELECT id, title, views FROM articles ORDER BY views DESC LIMIT 5"
    )
    .all();
  return NextResponse.json(rows);
}
