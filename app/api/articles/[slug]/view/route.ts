import { NextRequest, NextResponse } from "next/server";
import db from "@/lib/db";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;

    const article = db
      .prepare("SELECT id, views FROM articles WHERE slug = ?")
      .get(slug) as { id: string; views: number } | undefined;

    if (!article) {
      return NextResponse.json({ error: "Article not found" }, { status: 404 });
    }

    db.prepare("UPDATE articles SET views = views + 1 WHERE id = ?").run(article.id);

    return NextResponse.json({ views: article.views + 1 });
  } catch (error) {
    console.error("Error incrementing view:", error);
    return NextResponse.json({ error: "Failed to increment view" }, { status: 500 });
  }
}
