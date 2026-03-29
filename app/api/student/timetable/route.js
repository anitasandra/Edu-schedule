import { getServerSession } from 'next-auth';
import pool from '@/lib/db';

export async function GET(request) {
  try {
    const session = await getServerSession();
    if (!session || session.user.role !== 'student') {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const academicYear = searchParams.get('academicYear') || new Date().getFullYear().toString();
    
    const [timetable] = await pool.query(
      `SELECT t.*, 
              u.name as unit_name, u.code as unit_code,
              lec.user_id as lecturer_user_id,
              luser.name as lecturer_name,
              r.name as room_name, r.building,
              c.name as course_name, c.code as course_code,
              cs.session_date, cs.status as session_status, cs.checkin_time
       FROM timetable t
       JOIN units u ON t.unit_id = u.id
       JOIN lecturers lec ON t.lecturer_id = lec.id
       JOIN users luser ON lec.user_id = luser.id
       JOIN rooms r ON t.room_id = r.id
       JOIN courses c ON t.course_id = c.id
       LEFT JOIN class_sessions cs ON t.id = cs.timetable_id 
         AND cs.session_date = CURDATE()
       WHERE t.course_id = ? AND t.semester = ? 
         AND t.academic_year = ? AND t.status != 'cancelled'
       ORDER BY t.day_of_week, t.start_time`,
      [session.user.courseId, session.user.semester, academicYear]
    );
    
    return Response.json(timetable);
  } catch (error) {
    console.error('GET student timetable error:', error);
    return Response.json({ error: 'Failed to fetch timetable' }, { status: 500 });
  }
}
