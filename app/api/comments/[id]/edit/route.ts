import { NextRequest, NextResponse } from "next/server";
import db from "@/lib/db";
import { getUserFromTokenOrSession } from "@/lib/auth";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getUserFromTokenOrSession(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const { body } = (await req.json()) as { body?: string };

    if (!body || !body.trim()) {
      return NextResponse.json(
        { error: "Comment body is required" },
        { status: 400 }
      );
    }

    const comment = db
      .prepare(
        "SELECT id, user_id, deleted_by_user FROM comments WHERE id = ?"
      )
      .get(id) as
      | { id: string; user_id?: string; deleted_by_user?: number }
      | undefined;

    if (!comment) {
      return NextResponse.json({ error: "Comment not found" }, { status: 404 });
    }

    if (!comment.user_id || comment.user_id !== user.id) {
      return NextResponse.json(
        { error: "You can only edit your own comments" },
        { status: 403 }
      );
    }

    if (comment.deleted_by_user === 1) {
      return NextResponse.json(
        { error: "Deleted comments cannot be edited" },
        { status: 400 }
      );
    }

    const editedAt = new Date().toISOString();
    db.prepare(
      "UPDATE comments SET body = ?, edited_at = ? WHERE id = ?"
    ).run(body.trim(), editedAt, id);

    const updated = db
      .prepare(
        "SELECT id, article_id, user_id, parent_id, author, body, likes, created_at, edited_at, deleted_by_user FROM comments WHERE id = ?"
      )
      .get(id);

    return NextResponse.json(updated);
  } catch (error) {
    console.error("Error editing comment:", error);
    return NextResponse.json(
      { error: "Failed to edit comment" },
      { status: 500 }
    );
  }
}
