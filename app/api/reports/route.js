import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import pool from '@/lib/db';

export async function GET(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user.role !== 'admin') {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Fetch actual data for all report types
    const [users] = await pool.query(`
      SELECT u.*, 
             CASE 
               WHEN s.id IS NOT NULL THEN 'Student'
               WHEN l.id IS NOT NULL THEN 'Lecturer'
               ELSE 'Unknown'
             END as role,
             s.reg_number, s.course_id, s.semester,
             l.staff_id, l.department,
             c.name as course_name
      FROM users u
      LEFT JOIN students s ON u.id = s.user_id
      LEFT JOIN lecturers l ON u.id = l.user_id
      LEFT JOIN courses c ON s.course_id = c.id
      ORDER BY u.name
    `);

    const [courses] = await pool.query(`
      SELECT c.*, 
             COUNT(s.id) as student_count,
             COUNT(u.id) as unit_count
      FROM courses c
      LEFT JOIN students s ON c.id = s.course_id
      LEFT JOIN units u ON c.id = u.course_id
      GROUP BY c.id
      ORDER BY c.name
    `);

    const [units] = await pool.query(`
      SELECT u.*, c.name as course_name, c.code as course_code
      FROM units u
      JOIN courses c ON u.course_id = c.id
      ORDER BY c.name, u.semester, u.name
    `);

    const [rooms] = await pool.query(`
      SELECT r.*, 
             COUNT(t.id) as timetable_usage
      FROM rooms r
      LEFT JOIN timetable t ON r.id = t.room_id
      GROUP BY r.id
      ORDER BY r.building, r.name
    `);

    const [timetable] = await pool.query(`
      SELECT t.*, 
             u.name as unit_name, u.code as unit_code,
             l.name as lecturer_name,
             r.name as room_name, r.building,
             c.name as course_name, c.code as course_code
      FROM timetable t
      JOIN units u ON t.unit_id = u.id
      JOIN lecturers lec ON t.lecturer_id = lec.id
      JOIN users l ON lec.user_id = l.id
      JOIN rooms r ON t.room_id = r.id
      JOIN courses c ON t.course_id = c.id
      ORDER BY t.day_of_week, t.start_time
    `);

    return Response.json({
      users: users,
      courses: courses,
      units: units,
      rooms: rooms,
      timetable: timetable
    });

  } catch (error) {
    console.error('GET reports error:', error);
    return Response.json({ error: 'Failed to fetch report data' }, { status: 500 });
  }
}
