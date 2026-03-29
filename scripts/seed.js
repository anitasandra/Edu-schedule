import bcrypt from 'bcryptjs';
import pool from '../lib/db.js';

const academicYear = '2025/2026';

async function seedDatabase() {
  try {
    console.log('Starting database seeding...');

    // Clear existing data (in order of dependencies)
    await pool.query('DELETE FROM activity_logs');
    await pool.query('DELETE FROM notifications');
    await pool.query('DELETE FROM makeup_classes');
    await pool.query('DELETE FROM class_sessions');
    await pool.query('DELETE FROM lecturer_units');
    await pool.query('DELETE FROM timetable');
    await pool.query('DELETE FROM units');
    await pool.query('DELETE FROM rooms');
    await pool.query('DELETE FROM students');
    await pool.query('DELETE FROM lecturers');
    await pool.query('DELETE FROM users');
    await pool.query('DELETE FROM courses');

    console.log('Cleared existing data');

    // Create courses
    const [course1] = await pool.query(
      'INSERT INTO courses (name, code, department, duration_years) VALUES (?, ?, ?, ?)',
      ['Bachelor of Science in Information Technology', 'BSC-IT', 'Computer Science', 3]
    );
    const [course2] = await pool.query(
      'INSERT INTO courses (name, code, department, duration_years) VALUES (?, ?, ?, ?)',
      ['Bachelor of Business Administration', 'BBA', 'Business', 3]
    );

    console.log('Created courses');

    // Create users and profiles
    const adminPassword = await bcrypt.hash('admin123', 12);
    const [adminUser] = await pool.query(
      'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
      ['System Administrator', 'admin@eduschedule.edu', adminPassword, 'admin']
    );

    // Create lecturers
    const lecturerPassword = await bcrypt.hash('lecturer123', 12);
    const [lecturer1User] = await pool.query(
      'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
      ['Dr. John Smith', 'john.smith@eduschedule.edu', lecturerPassword, 'lecturer']
    );
    const [lecturer1] = await pool.query(
      'INSERT INTO lecturers (user_id, staff_id, department) VALUES (?, ?, ?)',
      [lecturer1User.insertId, 'STF001', 'Computer Science']
    );

    const [lecturer2User] = await pool.query(
      'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
      ['Prof. Jane Doe', 'jane.doe@eduschedule.edu', lecturerPassword, 'lecturer']
    );
    const [lecturer2] = await pool.query(
      'INSERT INTO lecturers (user_id, staff_id, department) VALUES (?, ?, ?)',
      [lecturer2User.insertId, 'STF002', 'Business']
    );

    const [lecturer3User] = await pool.query(
      'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
      ['Dr. Robert Johnson', 'robert.johnson@eduschedule.edu', lecturerPassword, 'lecturer']
    );
    const [lecturer3] = await pool.query(
      'INSERT INTO lecturers (user_id, staff_id, department) VALUES (?, ?, ?)',
      [lecturer3User.insertId, 'STF003', 'Computer Science']
    );

    console.log('Created lecturers');

    // Create students
    const studentPassword = await bcrypt.hash('student123', 12);
    const students = [];
    
    for (let i = 1; i <= 10; i++) {
      const courseId = i <= 6 ? course1.insertId : course2.insertId;
      const semester = i <= 2 ? '1.1' : i <= 4 ? '1.2' : i <= 6 ? '2.1' : i <= 8 ? '2.2' : '3.1';
      
      const [studentUser] = await pool.query(
        'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
        [`Student ${i}`, `student${i}@eduschedule.edu`, studentPassword, 'student']
      );
      
      const [student] = await pool.query(
        'INSERT INTO students (user_id, reg_number, course_id, semester) VALUES (?, ?, ?, ?)',
        [studentUser.insertId, `REG${2025}${String(i).padStart(4, '0')}`, courseId, semester]
      );
      
      students.push({ user: studentUser, profile: student });
    }

    console.log('Created students');

    // Create rooms
    const [room1] = await pool.query(
      'INSERT INTO rooms (name, building, capacity, room_type) VALUES (?, ?, ?, ?)',
      ['Lab 101', 'Science Building', 30, 'lab']
    );
    const [room2] = await pool.query(
      'INSERT INTO rooms (name, building, capacity, room_type) VALUES (?, ?, ?, ?)',
      ['Lecture Hall A', 'Main Building', 100, 'lecture_hall']
    );
    const [room3] = await pool.query(
      'INSERT INTO rooms (name, building, capacity, room_type) VALUES (?, ?, ?, ?)',
      ['Seminar Room 1', 'Business Building', 25, 'seminar_room']
    );
    const [room4] = await pool.query(
      'INSERT INTO rooms (name, building, capacity, room_type) VALUES (?, ?, ?, ?)',
      ['Lab 102', 'Science Building', 30, 'lab']
    );
    const [room5] = await pool.query(
      'INSERT INTO rooms (name, building, capacity, room_type) VALUES (?, ?, ?, ?)',
      ['Tutorial Room 1', 'Main Building', 20, 'tutorial_room']
    );

    console.log('Created rooms');

    // Create units
    const [unit1] = await pool.query(
      'INSERT INTO units (name, code, course_id, semester, credit_hours) VALUES (?, ?, ?, ?, ?)',
      ['Introduction to Programming', 'IT101', course1.insertId, '1.1', 4]
    );
    const [unit2] = await pool.query(
      'INSERT INTO units (name, code, course_id, semester, credit_hours) VALUES (?, ?, ?, ?, ?)',
      ['Database Systems', 'IT201', course1.insertId, '1.2', 4]
    );
    const [unit3] = await pool.query(
      'INSERT INTO units (name, code, course_id, semester, credit_hours) VALUES (?, ?, ?, ?, ?)',
      ['Web Development', 'IT301', course1.insertId, '2.1', 3]
    );
    const [unit4] = await pool.query(
      'INSERT INTO units (name, code, course_id, semester, credit_hours) VALUES (?, ?, ?, ?, ?)',
      ['Software Engineering', 'IT401', course1.insertId, '2.2', 4]
    );
    const [unit5] = await pool.query(
      'INSERT INTO units (name, code, course_id, semester, credit_hours) VALUES (?, ?, ?, ?, ?)',
      ['Business Mathematics', 'BBA101', course2.insertId, '1.1', 3]
    );
    const [unit6] = await pool.query(
      'INSERT INTO units (name, code, course_id, semester, credit_hours) VALUES (?, ?, ?, ?, ?)',
      ['Marketing Principles', 'BBA201', course2.insertId, '1.2', 3]
    );

    console.log('Created units');

    // Assign lecturers to units
    await pool.query(
      'INSERT INTO lecturer_units (lecturer_id, unit_id, academic_year, semester) VALUES (?, ?, ?, ?)',
      [lecturer1.insertId, unit1.insertId, academicYear, '1.1']
    );
    await pool.query(
      'INSERT INTO lecturer_units (lecturer_id, unit_id, academic_year, semester) VALUES (?, ?, ?, ?)',
      [lecturer1.insertId, unit3.insertId, academicYear, '2.1']
    );
    await pool.query(
      'INSERT INTO lecturer_units (lecturer_id, unit_id, academic_year, semester) VALUES (?, ?, ?, ?)',
      [lecturer2.insertId, unit5.insertId, academicYear, '1.1']
    );
    await pool.query(
      'INSERT INTO lecturer_units (lecturer_id, unit_id, academic_year, semester) VALUES (?, ?, ?, ?)',
      [lecturer2.insertId, unit6.insertId, academicYear, '1.2']
    );
    await pool.query(
      'INSERT INTO lecturer_units (lecturer_id, unit_id, academic_year, semester) VALUES (?, ?, ?, ?)',
      [lecturer3.insertId, unit2.insertId, academicYear, '1.2']
    );
    await pool.query(
      'INSERT INTO lecturer_units (lecturer_id, unit_id, academic_year, semester) VALUES (?, ?, ?, ?)',
      [lecturer3.insertId, unit4.insertId, academicYear, '2.2']
    );

    console.log('Assigned lecturers to units');

    // Create timetable entries
    const timetableEntries = [
      {
        unitId: unit1.insertId,
        lecturerId: lecturer1.insertId,
        roomId: room1.insertId,
        courseId: course1.insertId,
        semester: '1.1',
        dayOfWeek: 'Monday',
        startTime: '09:00:00',
        endTime: '11:00:00'
      },
      {
        unitId: unit2.insertId,
        lecturerId: lecturer3.insertId,
        roomId: room2.insertId,
        courseId: course1.insertId,
        semester: '1.2',
        dayOfWeek: 'Tuesday',
        startTime: '10:00:00',
        endTime: '12:00:00'
      },
      {
        unitId: unit3.insertId,
        lecturerId: lecturer1.insertId,
        roomId: room1.insertId,
        courseId: course1.insertId,
        semester: '2.1',
        dayOfWeek: 'Wednesday',
        startTime: '14:00:00',
        endTime: '16:00:00'
      },
      {
        unitId: unit4.insertId,
        lecturerId: lecturer3.insertId,
        roomId: room3.insertId,
        courseId: course1.insertId,
        semester: '2.2',
        dayOfWeek: 'Thursday',
        startTime: '11:00:00',
        endTime: '13:00:00'
      },
      {
        unitId: unit5.insertId,
        lecturerId: lecturer2.insertId,
        roomId: room4.insertId,
        courseId: course2.insertId,
        semester: '1.1',
        dayOfWeek: 'Monday',
        startTime: '13:00:00',
        endTime: '15:00:00'
      },
      {
        unitId: unit6.insertId,
        lecturerId: lecturer2.insertId,
        roomId: room5.insertId,
        courseId: course2.insertId,
        semester: '1.2',
        dayOfWeek: 'Friday',
        startTime: '09:00:00',
        endTime: '11:00:00'
      }
    ];

    for (const entry of timetableEntries) {
      await pool.query(
        `INSERT INTO timetable 
         (unit_id, lecturer_id, room_id, course_id, semester, academic_year, day_of_week, start_time, end_time)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          entry.unitId,
          entry.lecturerId,
          entry.roomId,
          entry.courseId,
          entry.semester,
          academicYear,
          entry.dayOfWeek,
          entry.startTime,
          entry.endTime
        ]
      );
    }

    console.log('Created timetable entries');

    // Create some sample notifications
    await pool.query(
      'INSERT INTO notifications (recipient_role, title, message, type) VALUES (?, ?, ?, ?)',
      ['all', 'Welcome to eduSchedule', 'The academic schedule management system is now live. Please check your timetables and stay updated with notifications.', 'general']
    );

    await pool.query(
      'INSERT INTO notifications (recipient_role, course_id, semester, title, message, type) VALUES (?, ?, ?, ?, ?, ?)',
      ['student', course1.insertId, '1.1', 'IT101 Schedule Update', 'Introduction to Programming class has been rescheduled to Lab 101 on Mondays 9-11 AM.', 'reschedule']
    );

    console.log('Created sample notifications');

    // Create activity logs
    await pool.query(
      'INSERT INTO activity_logs (user_id, action, target_table, target_id, details) VALUES (?, ?, ?, ?, ?)',
      [adminUser.insertId, 'CREATE', 'users', adminUser.insertId, 'System initialized with seed data']
    );

    console.log('Database seeding completed successfully!');
    console.log('\nLogin credentials:');
    console.log('Admin: admin@eduschedule.edu / admin123');
    console.log('Lecturer: john.smith@eduschedule.edu / lecturer123');
    console.log('Student: student1@eduschedule.edu / student123');

  } catch (error) {
    console.error('Seeding error:', error);
  } finally {
    process.exit();
  }
}

seedDatabase();
