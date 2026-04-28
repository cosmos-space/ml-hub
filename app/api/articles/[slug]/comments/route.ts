import { NextRequest, NextResponse } from "next/server";
import db from "@/lib/db";
import crypto from "crypto";

interface Comment {
  id: string;
  article_id: string;
  author: string;
  body: string;
  created_at: string;
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    
    // First get the article ID from the slug
    const article = db.prepare("SELECT id FROM articles WHERE slug = ?").get(slug) as { id: string } | undefined;
    
    if (!article) {
      return NextResponse.json({ error: "Article not found" }, { status: 404 });
    }
    
    // Get comments for this article
    const comments = db.prepare(`
      SELECT id, article_id, author, body, created_at 
      FROM comments 
      WHERE article_id = ? 
      ORDER BY created_at DESC
    `).all(article.id) as Comment[];
    
    return NextResponse.json(comments);
  } catch (error) {
    console.error("Error fetching comments:", error);
    return NextResponse.json({ error: "Failed to fetch comments" }, { status: 500 });
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const { author, body } = await req.json();
    
    if (!author?.trim() || !body?.trim()) {
      return NextResponse.json({ error: "Author and body are required" }, { status: 400 });
    }
    
    // First get the article ID from the slug
    const article = db.prepare("SELECT id FROM articles WHERE slug = ?").get(slug) as { id: string } | undefined;
    
    if (!article) {
      return NextResponse.json({ error: "Article not found" }, { status: 404 });
    }
    
    // Insert the comment
    const result = db.prepare(`
      INSERT INTO comments (id, article_id, author, body, created_at) 
      VALUES (?, ?, ?, ?, ?)
    `).run(crypto.randomUUID(), article.id, author.trim(), body.trim(), new Date().toISOString());
    
    // Get the inserted comment
    const comment = db.prepare(`
      SELECT id, article_id, author, body, created_at 
      FROM comments 
      WHERE rowid = ?
    `).get(result.lastInsertRowid) as Comment;
    
    return NextResponse.json(comment, { status: 201 });
  } catch (error) {
    console.error("Error creating comment:", error);
    return NextResponse.json({ error: "Failed to create comment" }, { status: 500 });
  }
}
