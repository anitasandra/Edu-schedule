import { getServerSession } from 'next-auth';
import pool from '@/lib/db';

export async function GET(request) {
  try {
    const session = await getServerSession();
    if (!session || session.user.role !== 'lecturer') {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const academicYear = searchParams.get('academicYear') || new Date().getFullYear().toString();
    
    const [schedule] = await pool.query(
      `SELECT t.*, 
              u.name as unit_name, u.code as unit_code,
              r.name as room_name, r.building,
              c.name as course_name, c.code as course_code
       FROM timetable t
       JOIN units u ON t.unit_id = u.id
       JOIN rooms r ON t.room_id = r.id
       JOIN courses c ON t.course_id = c.id
       WHERE t.lecturer_id = ? AND t.academic_year = ? AND t.status != 'cancelled'
       ORDER BY t.day_of_week, t.start_time`,
      [session.user.lecturerId, academicYear]
    );
    
    return Response.json(schedule);
  } catch (error) {
    console.error('GET lecturer schedule error:', error);
    return Response.json({ error: 'Failed to fetch schedule' }, { status: 500 });
  }
}
