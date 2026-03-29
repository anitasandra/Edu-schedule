import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import pool from '@/lib/db';

export async function GET(request) {
  try {
    const session = await getServerSession(authOptions);
    console.log('Dashboard API - Session:', session);
    
    if (!session) {
      console.log('Dashboard API - No session found');
      return Response.json({ error: 'No session found' }, { status: 401 });
    }
    
    if (!session.user || session.user.role !== 'admin') {
      console.log('Dashboard API - Unauthorized access. User role:', session.user?.role);
      return Response.json({ error: 'Unauthorized - Admin access required' }, { status: 401 });
    }

    // Get total users
    const [usersResult] = await pool.query('SELECT COUNT(*) as total FROM users');
    const totalUsers = usersResult[0].total;

    // Get total courses
    const [coursesResult] = await pool.query('SELECT COUNT(*) as total FROM courses');
    const totalCourses = coursesResult[0].total;

    // Get total active rooms
    const [roomsResult] = await pool.query('SELECT COUNT(*) as total FROM rooms WHERE is_active = 1');
    const totalRooms = roomsResult[0].total;

    // Get total units
    const [unitsResult] = await pool.query('SELECT COUNT(*) as total FROM units');
    const totalUnits = unitsResult[0].total;

    // Get classes today
    const dayOfWeek = new Date().toLocaleDateString('en-US', { weekday: 'long' });
    
    const [classesTodayResult] = await pool.query(
      'SELECT COUNT(*) as total FROM timetable WHERE day_of_week = ? AND status != "cancelled"',
      [dayOfWeek]
    );
    const classesToday = classesTodayResult[0].total;

    // Get cancellations this week (using timetable status)
    const weekStart = new Date();
    weekStart.setDate(weekStart.getDate() - weekStart.getDay());
    weekStart.setHours(0, 0, 0, 0);
    
    // Since we don't have dates in timetable, count cancelled entries for current week days
    const currentWeekDays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const [cancellationsResult] = await pool.query(
      'SELECT COUNT(*) as total FROM timetable WHERE status = "cancelled" AND day_of_week IN (?)',
      [currentWeekDays]
    );
    const cancellationsThisWeek = cancellationsResult[0].total;

    // Get additional stats for better dashboard
    const [studentsResult] = await pool.query('SELECT COUNT(*) as total FROM students');
    const totalStudents = studentsResult[0].total;

    const [lecturersResult] = await pool.query('SELECT COUNT(*) as total FROM lecturers');
    const totalLecturers = lecturersResult[0].total;

    const [activeTimetableResult] = await pool.query('SELECT COUNT(*) as total FROM timetable WHERE status = "scheduled"');
    const activeTimetableEntries = activeTimetableResult[0].total;

    return Response.json({
      totalUsers,
      totalCourses,
      totalRooms,
      totalUnits,
      classesToday,
      cancellationsThisWeek,
      totalStudents,
      totalLecturers,
      activeTimetableEntries
    });

  } catch (error) {
    console.error('Dashboard stats error:', error);
    return Response.json({ error: 'Failed to fetch dashboard stats' }, { status: 500 });
  }
}
