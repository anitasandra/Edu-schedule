import { getServerSession } from 'next-auth';
import pool from '@/lib/db';

export async function PUT(request, { params }) {
  try {
    const session = await getServerSession();
    if (!session || session.user.role !== 'admin') {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = params;
    const { 
      unitId, lecturerId, roomId, courseId, semester, academicYear,
      dayOfWeek, startTime, endTime, status 
    } = await request.json();

    const connection = await pool.getConnection();
    await connection.beginTransaction();

    try {
      // Get current timetable entry
      const [current] = await connection.query(
        'SELECT * FROM timetable WHERE id = ?',
        [id]
      );
      
      if (current.length === 0) {
        throw new Error('Timetable entry not found');
      }

      const currentEntry = current[0];

      // Check for conflicts if time/room/lecturer is being changed
      if (roomId !== currentEntry.room_id || dayOfWeek !== currentEntry.day_of_week || 
          startTime !== currentEntry.start_time || endTime !== currentEntry.end_time ||
          lecturerId !== currentEntry.lecturer_id) {
        
        // Check room conflicts
        const [roomConflicts] = await connection.query(
          `SELECT id FROM timetable 
           WHERE room_id = ? AND day_of_week = ? AND academic_year = ? AND semester = ?
           AND ((start_time <= ? AND end_time > ?) OR (start_time < ? AND end_time >= ?))
           AND status != 'cancelled' AND id != ?`,
          [roomId, dayOfWeek, academicYear, semester, startTime, startTime, endTime, endTime, id]
        );
        
        if (roomConflicts.length > 0) {
          throw new Error('Room is already booked at this time');
        }

        // Check lecturer conflicts
        const [lecturerConflicts] = await connection.query(
          `SELECT id FROM timetable 
           WHERE lecturer_id = ? AND day_of_week = ? AND academic_year = ? AND semester = ?
           AND ((start_time <= ? AND end_time > ?) OR (start_time < ? AND end_time >= ?))
           AND status != 'cancelled' AND id != ?`,
          [lecturerId, dayOfWeek, academicYear, semester, startTime, startTime, endTime, endTime, id]
        );
        
        if (lecturerConflicts.length > 0) {
          throw new Error('Lecturer is already scheduled at this time');
        }

        // Check course conflicts
        const [courseConflicts] = await connection.query(
          `SELECT id FROM timetable 
           WHERE course_id = ? AND semester = ? AND day_of_week = ? AND academic_year = ?
           AND ((start_time <= ? AND end_time > ?) OR (start_time < ? AND end_time >= ?))
           AND status != 'cancelled' AND id != ?`,
          [courseId, semester, dayOfWeek, academicYear, startTime, startTime, endTime, endTime, id]
        );
        
        if (courseConflicts.length > 0) {
          throw new Error('Course already has a unit scheduled at this time');
        }
      }

      // Update timetable entry
      await connection.query(
        `UPDATE timetable 
         SET unit_id = ?, lecturer_id = ?, room_id = ?, course_id = ?, semester = ?, 
             academic_year = ?, day_of_week = ?, start_time = ?, end_time = ?, status = ?
         WHERE id = ?`,
        [unitId, lecturerId, roomId, courseId, semester, academicYear, 
         dayOfWeek, startTime, endTime, status || 'scheduled', id]
      );

      await connection.query(
        'INSERT INTO activity_logs (user_id, action, target_table, target_id, details) VALUES (?, ?, ?, ?, ?)',
        [session.user.userId, 'UPDATE', 'timetable', id, `Updated timetable entry for ${dayOfWeek} ${startTime}-${endTime}`]
      );

      await connection.commit();
      
      return Response.json({ message: 'Timetable entry updated successfully' });

    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }

  } catch (error) {
    console.error('PUT timetable error:', error);
    if (error.message.includes('already booked') || error.message.includes('already scheduled')) {
      return Response.json({ error: error.message }, { status: 409 });
    }
    if (error.message.includes('not found')) {
      return Response.json({ error: error.message }, { status: 404 });
    }
    return Response.json({ error: 'Failed to update timetable entry' }, { status: 500 });
  }
}

export async function DELETE(request, { params }) {
  try {
    const session = await getServerSession();
    if (!session || session.user.role !== 'admin') {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = params;

    const connection = await pool.getConnection();
    await connection.beginTransaction();

    try {
      // Check if timetable entry exists
      const [current] = await connection.query(
        'SELECT * FROM timetable WHERE id = ?',
        [id]
      );
      
      if (current.length === 0) {
        throw new Error('Timetable entry not found');
      }

      // Delete related class sessions
      await connection.query(
        'DELETE FROM class_sessions WHERE timetable_id = ?',
        [id]
      );

      // Delete timetable entry
      await connection.query(
        'DELETE FROM timetable WHERE id = ?',
        [id]
      );

      await connection.query(
        'INSERT INTO activity_logs (user_id, action, target_table, target_id, details) VALUES (?, ?, ?, ?, ?)',
        [session.user.userId, 'DELETE', 'timetable', id, `Deleted timetable entry`]
      );

      await connection.commit();
      
      return Response.json({ message: 'Timetable entry deleted successfully' });

    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }

  } catch (error) {
    console.error('DELETE timetable error:', error);
    if (error.message.includes('not found')) {
      return Response.json({ error: error.message }, { status: 404 });
    }
    return Response.json({ error: 'Failed to delete timetable entry' }, { status: 500 });
  }
}
