import db from "@/lib/db";
import { NextRequest } from "next/server";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    
    const article = db
      .prepare(
        `SELECT 
           a.id,
           a.title,
           a.slug,
           a.content,
           a.views,
           a.likes,
           a.dislikes,
           a.created_at,
           u.username AS author_name,
           u.email    AS author_email,
           p.avatar_url AS author_avatar_url
         FROM articles a
         LEFT JOIN users u ON a.author_id = u.id
         LEFT JOIN profiles p ON p.id = u.id
         WHERE a.slug = ?`
      )
      .get(slug);
    
    if (!article) {
      return Response.json({ article: null });
    }

    // Do NOT increment views here; handled by a separate endpoint
    return Response.json({ article });
  } catch (error) {
    console.error(error);
    return Response.json({ article: null });
  }
}
