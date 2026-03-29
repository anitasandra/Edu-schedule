import { getServerSession } from 'next-auth';
import pool from '@/lib/db';

export async function GET(request) {
  try {
    const session = await getServerSession();
    if (!session) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const unreadOnly = searchParams.get('unreadOnly') === 'true';
    
    let query = `
      SELECT n.*, 
             u.name as sender_name,
             c.name as course_name
      FROM notifications n
      LEFT JOIN users u ON n.recipient_id = u.id
      LEFT JOIN courses c ON n.course_id = c.id
      WHERE (n.recipient_id = ? OR n.recipient_id IS NULL)
    `;
    
    const params = [session.user.userId];
    
    // Filter by role
    if (session.user.role !== 'admin') {
      query += ' AND (n.recipient_role = ? OR n.recipient_role = ?)';
      params.push(session.user.role, 'all');
    }
    
    // Filter by course/semester for students
    if (session.user.role === 'student') {
      query += ' AND (n.course_id IS NULL OR n.course_id = ?)';
      query += ' AND (n.semester IS NULL OR n.semester = ?)';
      params.push(session.user.courseId, session.user.semester);
    }
    
    if (unreadOnly) {
      query += ' AND n.is_read = false';
    }
    
    query += ' ORDER BY n.created_at DESC LIMIT 50';
    
    const [notifications] = await pool.query(query, params);
    return Response.json(notifications);
  } catch (error) {
    console.error('GET notifications error:', error);
    return Response.json({ error: 'Failed to fetch notifications' }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const session = await getServerSession();
    if (!session || session.user.role !== 'admin') {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { 
      recipientId, recipientRole, courseId, semester, 
      title, message, type 
    } = await request.json();
    
    if (!title || !message) {
      return Response.json({ error: 'Title and message are required' }, { status: 400 });
    }

    const connection = await pool.getConnection();
    await connection.beginTransaction();

    try {
      const [result] = await connection.query(
        `INSERT INTO notifications 
         (recipient_id, recipient_role, course_id, semester, title, message, type)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [recipientId || null, recipientRole || 'all', courseId || null, 
         semester || null, title, message, type || 'general']
      );

      // Log activity
      await connection.query(
        'INSERT INTO activity_logs (user_id, action, target_table, target_id, details) VALUES (?, ?, ?, ?, ?)',
        [session.user.userId, 'CREATE', 'notifications', result.insertId, `Sent notification: ${title}`]
      );

      await connection.commit();
      
      return Response.json({ 
        message: 'Notification sent successfully', 
        notificationId: result.insertId 
      }, { status: 201 });

    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }

  } catch (error) {
    console.error('POST notifications error:', error);
    return Response.json({ error: 'Failed to send notification' }, { status: 500 });
  }
}
