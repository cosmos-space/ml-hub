import { NextRequest, NextResponse } from "next/server";
import db from "@/lib/db";
import { getUserFromTokenOrSession } from "@/lib/auth";

export async function GET(req: NextRequest) {
  try {
    const user = await getUserFromTokenOrSession(req);
    if (!user) {
      return NextResponse.json({ notifications: [] });
    }

    const { searchParams } = new URL(req.url);
    const includeDismissed = searchParams.get('includeDismissed') === 'true';

    // Get notifications for this user
    let query = `
      SELECT id, type, title, message, created_at, article_id, dismissed
      FROM notifications 
      WHERE user_id = ?
    `;
    
    if (!includeDismissed) {
      query += ' AND dismissed = false';
    }
    
    query += ' ORDER BY created_at DESC LIMIT 50';

    const notifications = db.prepare(query).all(user.id);

    return NextResponse.json({ notifications });
  } catch (error) {
    console.error("Error fetching notifications:", error);
    return NextResponse.json({ notifications: [] });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getUserFromTokenOrSession(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { notificationId, action } = await req.json();
    
    if (!notificationId) {
      return NextResponse.json({ error: "Notification ID required" }, { status: 400 });
    }

    if (action === 'delete') {
      // Permanently delete notification
      db.prepare("DELETE FROM notifications WHERE id = ? AND user_id = ?")
        .run(notificationId, user.id);
    } else {
      // Mark notification as dismissed
      db.prepare("UPDATE notifications SET dismissed = true WHERE id = ? AND user_id = ?")
        .run(notificationId, user.id);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error managing notification:", error);
    return NextResponse.json({ error: "Failed to manage notification" }, { status: 500 });
  }
}
