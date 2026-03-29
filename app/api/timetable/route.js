import { getServerSession } from 'next-auth';
import pool from '@/lib/db';

export async function GET(request) {
  try {
    const session = await getServerSession();
    if (!session) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const courseId = searchParams.get('courseId');
    const semester = searchParams.get('semester');
    const academicYear = searchParams.get('academicYear');
    const lecturerId = searchParams.get('lecturerId');
    const roomId = searchParams.get('roomId');
    
    let query = `
      SELECT t.*, 
             u.name as unit_name, u.code as unit_code,
             lec.user_id as lecturer_user_id, lec.staff_id,
             luser.name as lecturer_name,
             r.name as room_name, r.building, r.capacity,
             c.name as course_name, c.code as course_code
      FROM timetable t
      JOIN units u ON t.unit_id = u.id
      JOIN lecturers lec ON t.lecturer_id = lec.id
      JOIN users luser ON lec.user_id = luser.id
      JOIN rooms r ON t.room_id = r.id
      JOIN courses c ON t.course_id = c.id
    `;
    
    const params = [];
    const conditions = [];
    
    // Role-based filtering
    if (session.user.role === 'student') {
      conditions.push('t.course_id = ? AND t.semester = ?');
      params.push(session.user.courseId, session.user.semester);
    } else if (session.user.role === 'lecturer') {
      conditions.push('t.lecturer_id = ?');
      params.push(session.user.lecturerId);
    }
    
    // Additional filters
    if (courseId) {
      conditions.push('t.course_id = ?');
      params.push(courseId);
    }
    
    if (semester) {
      conditions.push('t.semester = ?');
      params.push(semester);
    }
    
    if (academicYear) {
      conditions.push('t.academic_year = ?');
      params.push(academicYear);
    }
    
    if (lecturerId) {
      conditions.push('t.lecturer_id = ?');
      params.push(lecturerId);
    }
    
    if (roomId) {
      conditions.push('t.room_id = ?');
      params.push(roomId);
    }
    
    if (conditions.length > 0) {
      query += ' WHERE ' + conditions.join(' AND ');
    }
    
    query += ' ORDER BY t.day_of_week, t.start_time';
    
    const [timetable] = await pool.query(query, params);
    return Response.json(timetable);
  } catch (error) {
    console.error('GET timetable error:', error);
    return Response.json({ error: 'Failed to fetch timetable' }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const session = await getServerSession();
    if (!session || session.user.role !== 'admin') {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { 
      unitId, lecturerId, roomId, courseId, semester, academicYear,
      dayOfWeek, startTime, endTime 
    } = await request.json();
    
    if (!unitId || !lecturerId || !roomId || !courseId || !semester || !academicYear || !dayOfWeek || !startTime || !endTime) {
      return Response.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const connection = await pool.getConnection();
    await connection.beginTransaction();

    try {
      // Check for room conflicts
      const [roomConflicts] = await connection.query(
        `SELECT id FROM timetable 
         WHERE room_id = ? AND day_of_week = ? AND academic_year = ? AND semester = ?
         AND ((start_time <= ? AND end_time > ?) OR (start_time < ? AND end_time >= ?))
         AND status != 'cancelled'`,
        [roomId, dayOfWeek, academicYear, semester, startTime, startTime, endTime, endTime]
      );
      
      if (roomConflicts.length > 0) {
        throw new Error('Room is already booked at this time');
      }

      // Check for lecturer conflicts
      const [lecturerConflicts] = await connection.query(
        `SELECT id FROM timetable 
         WHERE lecturer_id = ? AND day_of_week = ? AND academic_year = ? AND semester = ?
         AND ((start_time <= ? AND end_time > ?) OR (start_time < ? AND end_time >= ?))
         AND status != 'cancelled'`,
        [lecturerId, dayOfWeek, academicYear, semester, startTime, startTime, endTime, endTime]
      );
      
      if (lecturerConflicts.length > 0) {
        throw new Error('Lecturer is already scheduled at this time');
      }

      // Check for course/semester conflicts
      const [courseConflicts] = await connection.query(
        `SELECT id FROM timetable 
         WHERE course_id = ? AND semester = ? AND day_of_week = ? AND academic_year = ?
         AND ((start_time <= ? AND end_time > ?) OR (start_time < ? AND end_time >= ?))
         AND status != 'cancelled'`,
        [courseId, semester, dayOfWeek, academicYear, startTime, startTime, endTime, endTime]
      );
      
      if (courseConflicts.length > 0) {
        throw new Error('Course already has a unit scheduled at this time');
      }

      // Create timetable entry
      const [result] = await connection.query(
        `INSERT INTO timetable 
         (unit_id, lecturer_id, room_id, course_id, semester, academic_year, day_of_week, start_time, end_time)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [unitId, lecturerId, roomId, courseId, semester, academicYear, dayOfWeek, startTime, endTime]
      );

      await connection.query(
        'INSERT INTO activity_logs (user_id, action, target_table, target_id, details) VALUES (?, ?, ?, ?, ?)',
        [session.user.userId, 'CREATE', 'timetable', result.insertId, `Created timetable entry for ${dayOfWeek} ${startTime}-${endTime}`]
      );

      await connection.commit();
      
      return Response.json({ 
        message: 'Timetable entry created successfully', 
        timetableId: result.insertId 
      }, { status: 201 });

    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }

  } catch (error) {
    console.error('POST timetable error:', error);
    if (error.message.includes('already booked') || error.message.includes('already scheduled')) {
      return Response.json({ error: error.message }, { status: 409 });
    }
    return Response.json({ error: 'Failed to create timetable entry' }, { status: 500 });
  }
}
