import { getServerSession } from 'next-auth';
import pool from '@/lib/db';

export async function PUT(request, { params }) {
  try {
    const session = await getServerSession();
    if (!session) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = params;

    // Verify the notification belongs to the user or is a broadcast
    const [notificationCheck] = await pool.query(
      'SELECT * FROM notifications WHERE id = ? AND (recipient_id = ? OR recipient_id IS NULL)',
      [id, session.user.userId]
    );

    if (notificationCheck.length === 0) {
      return Response.json({ error: 'Notification not found' }, { status: 404 });
    }

    // Mark as read
    await pool.query(
      'UPDATE notifications SET is_read = true WHERE id = ?',
      [id]
    );

    return Response.json({ message: 'Notification marked as read' });

  } catch (error) {
    console.error('Mark notification read error:', error);
    return Response.json({ error: 'Failed to mark notification as read' }, { status: 500 });
  }
}
