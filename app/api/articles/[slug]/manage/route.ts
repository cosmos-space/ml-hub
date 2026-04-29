import { NextRequest, NextResponse } from "next/server";
import db from "@/lib/db";
import { getUserFromTokenOrSession } from "@/lib/auth";

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const user = await getUserFromTokenOrSession(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { slug } = await params;
    const { title, content } = (await req.json()) as {
      title?: string;
      content?: string;
    };

    if (!title || !content) {
      return NextResponse.json(
        { error: "Title and content required" },
        { status: 400 }
      );
    }

    const article = db
      .prepare(
        "SELECT id, author_id FROM articles WHERE slug = ?"
      )
      .get(slug) as { id: string; author_id?: string } | undefined;

    if (!article) {
      return NextResponse.json({ error: "Article not found" }, { status: 404 });
    }

    const dbUser = db
      .prepare("SELECT is_admin FROM users WHERE id = ?")
      .get(user.id) as { is_admin: number } | undefined;

    if (!dbUser || dbUser.is_admin !== 1) {
      return NextResponse.json({ error: "Admins only" }, { status: 403 });
    }

    db.prepare(
      "UPDATE articles SET title = ?, content = ? WHERE id = ?"
    ).run(title, content, article.id);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error updating article:", error);
    return NextResponse.json(
      { error: "Failed to update article" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const user = await getUserFromTokenOrSession(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { slug } = await params;

    const article = db
      .prepare(
        "SELECT id, author_id FROM articles WHERE slug = ?"
      )
      .get(slug) as { id: string; author_id?: string } | undefined;

    if (!article) {
      return NextResponse.json({ error: "Article not found" }, { status: 404 });
    }

    const dbUser = db
      .prepare("SELECT is_admin FROM users WHERE id = ?")
      .get(user.id) as { is_admin: number } | undefined;

    if (!dbUser || dbUser.is_admin !== 1) {
      return NextResponse.json({ error: "Admins only" }, { status: 403 });
    }

    db.prepare("DELETE FROM articles WHERE id = ?").run(article.id);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting article:", error);
    return NextResponse.json(
      { error: "Failed to delete article" },
      { status: 500 }
    );
  }
}
