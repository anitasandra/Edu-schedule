import { getServerSession } from 'next-auth';
import pool from '@/lib/db';

export async function POST(request) {
  try {
    const session = await getServerSession();
    if (!session || session.user.role !== 'lecturer') {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { timetableId } = await request.json();
    
    if (!timetableId) {
      return Response.json({ error: 'Timetable ID is required' }, { status: 400 });
    }

    const connection = await pool.getConnection();
    await connection.beginTransaction();

    try {
      // Get timetable details
      const [timetableResult] = await connection.query(
        `SELECT t.*, u.name as unit_name, c.name as course_name, c.id as course_id, t.semester
         FROM timetable t
         JOIN units u ON t.unit_id = u.id
         JOIN courses c ON t.course_id = c.id
         WHERE t.id = ? AND t.lecturer_id = ?`,
        [timetableId, session.user.lecturerId]
      );

      if (timetableResult.length === 0) {
        throw new Error('Timetable entry not found or unauthorized');
      }

      const timetable = timetableResult[0];
      const today = new Date().toISOString().split('T')[0];
      
      // Check if session already exists for today
      const [existingSession] = await connection.query(
        'SELECT * FROM class_sessions WHERE timetable_id = ? AND session_date = ?',
        [timetableId, today]
      );

      if (existingSession.length > 0) {
        const sessionRecord = existingSession[0];
        if (sessionRecord.status === 'active') {
          throw new Error('Class already checked in');
        } else if (sessionRecord.status === 'cancelled') {
          throw new Error('Cannot check in to cancelled class');
        } else if (sessionRecord.status === 'completed') {
          throw new Error('Class already completed');
        }
      }

      // Check time window (30 min before to 15 min after start time)
      const now = new Date();
      const classStart = new Date();
      const [hours, minutes] = timetable.start_time.split(':');
      classStart.setHours(parseInt(hours), parseInt(minutes), 0, 0);
      
      const earliest = new Date(classStart.getTime() - 30 * 60 * 1000); // 30 min before
      const latest = new Date(classStart.getTime() + 15 * 60 * 1000);   // 15 min after
      
      if (now < earliest) {
        throw new Error('Too early to check in. Check-in opens 30 minutes before class.');
      }
      
      if (now > latest) {
        throw new Error('Too late to check in. Check-in closes 15 minutes after class starts.');
      }

      // Create or update session
      let sessionId;
      if (existingSession.length > 0) {
        // Update existing session
        await connection.query(
          'UPDATE class_sessions SET status = ?, checkin_time = NOW() WHERE id = ?',
          ['active', existingSession[0].id]
        );
        sessionId = existingSession[0].id;
      } else {
        // Create new session
        const [sessionResult] = await connection.query(
          'INSERT INTO class_sessions (timetable_id, session_date, status, checkin_time) VALUES (?, ?, ?, NOW())',
          [timetableId, today, 'active']
        );
        sessionId = sessionResult.insertId;
      }

      // Update room status (you might want to implement room status tracking)
      // This would require a rooms_status table or similar

      // Create notifications for students
      await connection.query(
        `INSERT INTO notifications (recipient_role, course_id, semester, title, message, type) 
         VALUES ('student', ?, ?, ?, ?, 'checkin')`,
        [
          timetable.course_id,
          timetable.semester,
          `Class Started: ${timetable.unit_name}`,
          `Your class ${timetable.unit_name} has started. Room: ${timetable.room_name || 'TBA'}`
        ]
      );

      // Log activity
      await connection.query(
        'INSERT INTO activity_logs (user_id, action, target_table, target_id, details) VALUES (?, ?, ?, ?, ?)',
        [session.user.userId, 'CHECKIN', 'class_sessions', sessionId, `Checked in to ${timetable.unit_name}`]
      );

      await connection.commit();
      
      return Response.json({ 
        message: 'Check-in successful',
        sessionId 
      });

    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }

  } catch (error) {
    console.error('Check-in error:', error);
    if (error.message.includes('not found') || error.message.includes('unauthorized') || 
        error.message.includes('already') || error.message.includes('Too early') || 
        error.message.includes('Too late')) {
      return Response.json({ error: error.message }, { status: 400 });
    }
    return Response.json({ error: 'Failed to check in' }, { status: 500 });
  }
}
