import { getServerSession } from 'next-auth';
import pool from '@/lib/db';

export async function GET(request) {
  try {
    const session = await getServerSession();
    if (!session || session.user.role !== 'admin') {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get total users
    const [usersResult] = await pool.query('SELECT COUNT(*) as total FROM users');
    const totalUsers = usersResult[0].total;

    // Get total courses
    const [coursesResult] = await pool.query('SELECT COUNT(*) as total FROM courses');
    const totalCourses = coursesResult[0].total;

    // Get total rooms
    const [roomsResult] = await pool.query('SELECT COUNT(*) as total FROM rooms WHERE is_active = true');
    const totalRooms = roomsResult[0].total;

    // Get total units
    const [unitsResult] = await pool.query('SELECT COUNT(*) as total FROM units');
    const totalUnits = unitsResult[0].total;

    // Get classes today
    const today = new Date().toISOString().split('T')[0];
    const dayOfWeek = new Date().toLocaleDateString('en-US', { weekday: 'long' });
    
    const [classesTodayResult] = await pool.query(
      `SELECT COUNT(*) as total FROM timetable t
       JOIN class_sessions cs ON t.id = cs.timetable_id
       WHERE cs.session_date = ? AND t.day_of_week = ? AND t.status != 'cancelled'`,
      [today, dayOfWeek]
    );
    const classesToday = classesTodayResult[0].total;

    // Get cancellations this week
    const weekStart = new Date();
    weekStart.setDate(weekStart.getDate() - weekStart.getDay());
    weekStart.setHours(0, 0, 0, 0);
    
    const [cancellationsResult] = await pool.query(
      `SELECT COUNT(*) as total FROM class_sessions 
       WHERE status = 'cancelled' AND session_date >= ?`,
      [weekStart]
    );
    const cancellationsThisWeek = cancellationsResult[0].total;

    return Response.json({
      totalUsers,
      totalCourses,
      totalRooms,
      totalUnits,
      classesToday,
      cancellationsThisWeek
    });

  } catch (error) {
    console.error('Dashboard stats error:', error);
    return Response.json({ error: 'Failed to fetch dashboard stats' }, { status: 500 });
  }
}
