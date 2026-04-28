import db from "@/lib/db";
import { NextRequest } from "next/server";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    
    const article = db.prepare(`
      SELECT id, title, slug, content, views, created_at 
      FROM articles 
      WHERE slug = ?
    `).get(slug);
    
    if (!article) {
      return Response.json({ article: null });
    }
    
    // Increment views
    db.prepare("UPDATE articles SET views = views + 1 WHERE slug = ?").run(slug);
    
    return Response.json({ article });
  } catch (error) {
    console.error(error);
    return Response.json({ article: null });
  }
}
