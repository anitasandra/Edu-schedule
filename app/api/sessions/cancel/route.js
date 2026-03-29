import { getServerSession } from 'next-auth';
import pool from '@/lib/db';

export async function POST(request) {
  try {
    const session = await getServerSession();
    if (!session || (session.user.role !== 'lecturer' && session.user.role !== 'admin')) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { timetableId, reason } = await request.json();
    
    if (!timetableId || !reason) {
      return Response.json({ error: 'Timetable ID and reason are required' }, { status: 400 });
    }

    if (reason.length < 10) {
      return Response.json({ error: 'Reason must be at least 10 characters' }, { status: 400 });
    }

    const connection = await pool.getConnection();
    await connection.beginTransaction();

    try {
      // Get timetable details
      let timetableQuery = `
        SELECT t.*, u.name as unit_name, c.name as course_name, c.id as course_id, t.semester,
               l.user_id as lecturer_user_id, lu.name as lecturer_name
        FROM timetable t
        JOIN units u ON t.unit_id = u.id
        JOIN courses c ON t.course_id = c.id
        JOIN lecturers l ON t.lecturer_id = l.id
        JOIN users lu ON l.user_id = lu.id
        WHERE t.id = ?
      `;
      
      const params = [timetableId];
      
      // If lecturer, only allow canceling their own classes
      if (session.user.role === 'lecturer') {
        timetableQuery += ' AND t.lecturer_id = ?';
        params.push(session.user.lecturerId);
      }
      
      const [timetableResult] = await connection.query(timetableQuery, params);

      if (timetableResult.length === 0) {
        throw new Error('Timetable entry not found or unauthorized');
      }

      const timetable = timetableResult[0];
      const today = new Date().toISOString().split('T')[0];
      
      // Check if session exists for today
      const [existingSession] = await connection.query(
        'SELECT * FROM class_sessions WHERE timetable_id = ? AND session_date = ?',
        [timetableId, today]
      );

      if (existingSession.length > 0) {
        const sessionRecord = existingSession[0];
        if (sessionRecord.status === 'cancelled') {
          throw new Error('Class already cancelled');
        } else if (sessionRecord.status === 'completed') {
          throw new Error('Cannot cancel completed class');
        }
      }

      // Create or update session as cancelled
      let sessionId;
      if (existingSession.length > 0) {
        // Update existing session
        await connection.query(
          'UPDATE class_sessions SET status = ?, cancellation_reason = ?, cancelled_by = ? WHERE id = ?',
          ['cancelled', reason, session.user.userId, existingSession[0].id]
        );
        sessionId = existingSession[0].id;
      } else {
        // Create new cancelled session
        const [sessionResult] = await connection.query(
          'INSERT INTO class_sessions (timetable_id, session_date, status, cancellation_reason, cancelled_by) VALUES (?, ?, ?, ?, ?)',
          [timetableId, today, 'cancelled', reason, session.user.userId]
        );
        sessionId = sessionResult.insertId;
      }

      // Create notifications for students
      await connection.query(
        `INSERT INTO notifications (recipient_role, course_id, semester, title, message, type) 
         VALUES ('student', ?, ?, ?, ?, 'cancellation')`,
        [
          timetable.course_id,
          timetable.semester,
          `Class Cancelled: ${timetable.unit_name}`,
          `Your class ${timetable.unit_name} scheduled for today has been cancelled. Reason: ${reason}`
        ]
      );

      // Notify admin if cancelled by lecturer
      if (session.user.role === 'lecturer') {
        await connection.query(
          `INSERT INTO notifications (recipient_role, title, message, type) 
           VALUES ('admin', ?, ?, 'cancellation')`,
          [
            `Class Cancelled by Lecturer`,
            `Lecturer ${timetable.lecturer_name} cancelled ${timetable.unit_name}. Reason: ${reason}`
          ]
        );
      }

      // Log activity
      await connection.query(
        'INSERT INTO activity_logs (user_id, action, target_table, target_id, details) VALUES (?, ?, ?, ?, ?)',
        [session.user.userId, 'CANCEL', 'class_sessions', sessionId, `Cancelled ${timetable.unit_name}: ${reason}`]
      );

      await connection.commit();
      
      return Response.json({ 
        message: 'Class cancelled successfully',
        sessionId 
      });

    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }

  } catch (error) {
    console.error('Cancel class error:', error);
    if (error.message.includes('not found') || error.message.includes('unauthorized') || 
        error.message.includes('already cancelled') || error.message.includes('Cannot cancel')) {
      return Response.json({ error: error.message }, { status: 400 });
    }
    return Response.json({ error: 'Failed to cancel class' }, { status: 500 });
  }
}
