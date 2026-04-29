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

    const comment = db
      .prepare(
        "SELECT id, user_id, article_id, deleted_by_user FROM comments WHERE id = ?"
      )
      .get(id) as
      | { id: string; user_id?: string; article_id: string; deleted_by_user?: number }
      | undefined;

    if (!comment) {
      return NextResponse.json({ error: "Comment not found" }, { status: 404 });
    }

    const dbUser = db
      .prepare("SELECT is_admin FROM users WHERE id = ?")
      .get(user.id) as { is_admin: number } | undefined;
    const isAdmin = !!dbUser && dbUser.is_admin === 1;

    if (isAdmin) {
      db.prepare("DELETE FROM comment_reactions WHERE comment_id = ?").run(id);
      db.prepare("DELETE FROM comments WHERE id = ?").run(id);
      return NextResponse.json({ success: true, hardDeleted: true });
    }

    if (!comment.user_id || comment.user_id !== user.id) {
      return NextResponse.json(
        { error: "You can only delete your own comments" },
        { status: 403 }
      );
    }

    if (comment.deleted_by_user === 1) {
      return NextResponse.json({ success: true, alreadyDeleted: true });
    }

    db.prepare(
      "UPDATE comments SET body = '(deleted by user)', deleted_by_user = 1 WHERE id = ?"
    ).run(id);

    return NextResponse.json({ success: true, hardDeleted: false });
  } catch (error) {
    console.error("Error deleting comment:", error);
    return NextResponse.json(
      { error: "Failed to delete comment" },
      { status: 500 }
    );
  }
}
