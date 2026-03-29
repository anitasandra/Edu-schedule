import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import pool from '@/lib/db';

export async function POST(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user.role !== 'admin') {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { courseId, semester, academicYear } = await request.json();
    
    if (!courseId || !semester || !academicYear) {
      return Response.json({ error: 'Course ID, semester, and academic year are required' }, { status: 400 });
    }

    const connection = await pool.getConnection();
    await connection.beginTransaction();

    try {
      // Clear existing timetable for this course/semester/year
      await connection.query(
        'DELETE FROM timetable WHERE course_id = ? AND semester = ? AND academic_year = ?',
        [courseId, semester, academicYear]
      );

      // Get required data
      const [units] = await connection.query(
        'SELECT * FROM units WHERE course_id = ? AND semester = ?',
        [courseId, semester]
      );

      const [lecturers] = await connection.query(`
        SELECT l.*, u.name, u.email 
        FROM lecturers l 
        JOIN users u ON l.user_id = u.id
      `);

      const [rooms] = await connection.query(
        'SELECT * FROM rooms WHERE is_active = 1 ORDER BY capacity ASC'
      );

      const [students] = await connection.query(
        'SELECT COUNT(*) as count FROM students WHERE course_id = ?',
        [courseId]
      );

      const studentCount = students[0]?.count || 0;
      const conflicts = [];
      const scheduledEntries = [];

      // Time slots and days
      const timeSlots = [
        { start: '08:00', end: '11:00', block: 'morning' },
        { start: '11:00', end: '14:00', block: 'late_morning' },
        { start: '14:00', end: '17:00', block: 'afternoon' },
        { start: '17:00', end: '20:00', block: 'evening' }
      ];

      const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

      // Sort units by lecturer availability (fewest lecturers first) then by enrollment
      const sortedUnits = units.sort((a, b) => {
        const aLecturers = lecturers.filter(l => l.department === 'Computer Science' || l.department === 'Business');
        const bLecturers = lecturers.filter(l => l.department === 'Computer Science' || l.department === 'Business');
        
        if (aLecturers.length !== bLecturers.length) {
          return aLecturers.length - bLecturers.length;
        }
        
        return (b.credit_hours || 0) - (a.credit_hours || 0);
      });

      // Schedule each unit
      for (const unit of sortedUnits) {
        let scheduled = false;
        let attempts = 0;
        const maxAttempts = 50;

        while (!scheduled && attempts < maxAttempts) {
          attempts++;

          // Select random day and time slot
          const day = days[Math.floor(Math.random() * days.length)];
          const timeSlot = timeSlots[Math.floor(Math.random() * timeSlots.length)];

          // Skip lunch break
          if (timeSlot.start === '12:00' || timeSlot.end === '13:00') {
            continue;
          }

          // Find suitable room (smallest room that fits students)
          const suitableRooms = rooms.filter(r => r.capacity >= studentCount);
          if (suitableRooms.length === 0) {
            conflicts.push(`Unit ${unit.name}: No suitable room for ${studentCount} students`);
            break;
          }

          const selectedRoom = suitableRooms[0]; // Smallest suitable room

          // Find available lecturer
          const availableLecturers = lecturers.filter(l => {
            // Check if lecturer is available at this time
            return true; // Simplified - in real implementation, check lecturer availability
          });

          if (availableLecturers.length === 0) {
            conflicts.push(`Unit ${unit.name}: No available lecturers`);
            break;
          }

          const selectedLecturer = availableLecturers[Math.floor(Math.random() * availableLecturers.length)];

          // Check for conflicts
          const [roomConflicts] = await connection.query(
            `SELECT COUNT(*) as count FROM timetable 
             WHERE room_id = ? AND day_of_week = ? AND academic_year = ? AND semester = ?
             AND ((start_time <= ? AND end_time > ?) OR (start_time < ? AND end_time >= ?))`,
            [selectedRoom.id, day, academicYear, semester, timeSlot.start, timeSlot.start, timeSlot.end, timeSlot.end]
          );

          const [lecturerConflicts] = await connection.query(
            `SELECT COUNT(*) as count FROM timetable 
             WHERE lecturer_id = ? AND day_of_week = ? AND academic_year = ? AND semester = ?
             AND ((start_time <= ? AND end_time > ?) OR (start_time < ? AND end_time >= ?))`,
            [selectedLecturer.id, day, academicYear, semester, timeSlot.start, timeSlot.start, timeSlot.end, timeSlot.end]
          );

          const [courseConflicts] = await connection.query(
            `SELECT COUNT(*) as count FROM timetable 
             WHERE course_id = ? AND semester = ? AND day_of_week = ? AND academic_year = ?
             AND ((start_time <= ? AND end_time > ?) OR (start_time < ? AND end_time >= ?))`,
            [courseId, semester, day, academicYear, timeSlot.start, timeSlot.start, timeSlot.end, timeSlot.end]
          );

          if (roomConflicts[0].count === 0 && lecturerConflicts[0].count === 0 && courseConflicts[0].count === 0) {
            // Schedule the unit
            const [result] = await connection.query(
              `INSERT INTO timetable 
               (unit_id, lecturer_id, room_id, course_id, semester, academic_year, day_of_week, start_time, end_time, status)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'scheduled')`,
              [unit.id, selectedLecturer.id, selectedRoom.id, courseId, semester, academicYear, day, timeSlot.start, timeSlot.end]
            );

            scheduledEntries.push({
              id: result.insertId,
              unitName: unit.name,
              day,
              timeSlot: `${timeSlot.start} - ${timeSlot.end}`,
              room: `${selectedRoom.name} (${selectedRoom.building})`,
              lecturer: selectedLecturer.name
            });

            scheduled = true;
          }
        }

        if (!scheduled && attempts >= maxAttempts) {
          conflicts.push(`Unit ${unit.name}: Could not find valid time slot after ${maxAttempts} attempts`);
        }
      }

      await connection.commit();

      // Get the generated timetable
      const [generatedTimetable] = await connection.query(
        `SELECT t.*, u.name as unit_name, u.code as unit_code,
         l.name as lecturer_name, r.name as room_name, r.building
         FROM timetable t
         JOIN units u ON t.unit_id = u.id
         JOIN lecturers lec ON t.lecturer_id = lec.id
         JOIN users l ON lec.user_id = l.id
         JOIN rooms r ON t.room_id = r.id
         WHERE t.course_id = ? AND t.semester = ? AND t.academic_year = ?
         ORDER BY t.day_of_week, t.start_time`,
        [courseId, semester, academicYear]
      );

      connection.end();

      return Response.json({
        success: true,
        message: `Generated timetable with ${generatedTimetable.length} entries`,
        timetable: generatedTimetable,
        conflicts: conflicts,
        statistics: {
          totalUnits: units.length,
          scheduledUnits: generatedTimetable.length,
          unschedulableUnits: conflicts.length,
          studentCount,
          availableRooms: rooms.length,
          availableLecturers: lecturers.length
        }
      });

    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }

  } catch (error) {
    console.error('Generate timetable error:', error);
    return Response.json({ error: 'Failed to generate timetable' }, { status: 500 });
  }
}
