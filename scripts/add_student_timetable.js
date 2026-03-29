const mysql = require('mysql2/promise');

// Load environment variables manually
require('fs').readFileSync('.env.local', 'utf8')
  .split('\n')
  .filter(line => line.trim() && !line.startsWith('#'))
  .forEach(line => {
    const [key, ...valueParts] = line.split('=');
    if (key && valueParts.length > 0) {
      process.env[key] = valueParts.join('=').trim();
    }
  });

async function addStudentTimetable() {
  console.log('📅 Adding Sample Timetable for Students');
  console.log('=====================================');
  
  try {
    // Create connection
    const connection = await mysql.createConnection({
      host: process.env.DATABASE_HOST || process.env.DB_HOST,
      user: process.env.DATABASE_USER || process.env.DB_USER,
      password: process.env.DATABASE_PASSWORD || process.env.DB_PASSWORD,
      database: process.env.DATABASE_NAME || process.env.DB_NAME,
      port: process.env.DATABASE_PORT || 3306,
      charset: 'utf8mb4'
    });
    
    console.log('✅ Database connected successfully!');
    
    // Check if we have units and rooms
    const [units] = await connection.query('SELECT COUNT(*) as count FROM units');
    const [rooms] = await connection.query('SELECT COUNT(*) as count FROM rooms');
    const [lecturers] = await connection.query('SELECT COUNT(*) as count FROM lecturers');
    
    console.log(`\n📊 Current Data:`);
    console.log(`   Units: ${units[0].count}`);
    console.log(`   Rooms: ${rooms[0].count}`);
    console.log(`   Lecturers: ${lecturers[0].count}`);
    
    if (units[0].count === 0 || rooms[0].count === 0 || lecturers[0].count === 0) {
      console.log('\n❌ Missing required data. Please run the sample data script first.');
      connection.end();
      process.exit();
    }
    
    // Get existing data
    const [unitList] = await connection.query('SELECT id, name FROM units LIMIT 5');
    const [roomList] = await connection.query('SELECT id, name FROM rooms LIMIT 5');
    const [lecturerList] = await connection.query('SELECT id, staff_id FROM lecturers LIMIT 3');
    const [studentList] = await connection.query('SELECT s.user_id, s.course_id, s.semester, u.name FROM students s JOIN users u ON s.user_id = u.id');
    
    console.log(`\n👨‍🎓 Found ${studentList.length} students`);
    
    if (studentList.length === 0) {
      console.log('❌ No students found. Please register a student first.');
      connection.end();
      process.exit();
    }
    
    // Add timetable entries for each student
    console.log('\n📚 Adding timetable entries...');
    
    for (const student of studentList) {
      console.log(`\n📝 Processing: ${student.name} (Course: ${student.course_id}, Semester: ${student.semester})`);
      
      // Sample timetable for the week
      const timetableEntries = [
        {
          unit_id: unitList[0]?.id || 1,
          lecturer_id: lecturerList[0]?.id || 1,
          room_id: roomList[0]?.id || 1,
          course_id: student.course_id,
          semester: student.semester,
          academic_year: '2025',
          day_of_week: 'Monday',
          start_time: '08:00',
          end_time: '10:00',
          status: 'scheduled'
        },
        {
          unit_id: unitList[1]?.id || 2,
          lecturer_id: lecturerList[1]?.id || 2,
          room_id: roomList[1]?.id || 2,
          course_id: student.course_id,
          semester: student.semester,
          academic_year: '2025',
          day_of_week: 'Monday',
          start_time: '10:30',
          end_time: '12:30',
          status: 'scheduled'
        },
        {
          unit_id: unitList[2]?.id || 3,
          lecturer_id: lecturerList[2]?.id || 3,
          room_id: roomList[2]?.id || 3,
          course_id: student.course_id,
          semester: student.semester,
          academic_year: '2025',
          day_of_week: 'Tuesday',
          start_time: '09:00',
          end_time: '11:00',
          status: 'scheduled'
        },
        {
          unit_id: unitList[0]?.id || 1,
          lecturer_id: lecturerList[0]?.id || 1,
          room_id: roomList[0]?.id || 1,
          course_id: student.course_id,
          semester: student.semester,
          academic_year: '2025',
          day_of_week: 'Wednesday',
          start_time: '08:00',
          end_time: '10:00',
          status: 'scheduled'
        },
        {
          unit_id: unitList[1]?.id || 2,
          lecturer_id: lecturerList[1]?.id || 2,
          room_id: roomList[1]?.id || 2,
          course_id: student.course_id,
          semester: student.semester,
          academic_year: '2025',
          day_of_week: 'Thursday',
          start_time: '14:00',
          end_time: '16:00',
          status: 'scheduled'
        },
        {
          unit_id: unitList[2]?.id || 3,
          lecturer_id: lecturerList[2]?.id || 3,
          room_id: roomList[2]?.id || 3,
          course_id: student.course_id,
          semester: student.semester,
          academic_year: '2025',
          day_of_week: 'Friday',
          start_time: '11:00',
          end_time: '13:00',
          status: 'scheduled'
        }
      ];
      
      for (const entry of timetableEntries) {
        try {
          const [result] = await connection.query(
            `INSERT INTO timetable (unit_id, lecturer_id, room_id, course_id, semester, academic_year, day_of_week, start_time, end_time, status) 
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [entry.unit_id, entry.lecturer_id, entry.room_id, entry.course_id, entry.semester, entry.academic_year, entry.day_of_week, entry.start_time, entry.end_time, entry.status]
          );
          console.log(`   ✅ Added: ${entry.day_of_week} ${entry.start_time}-${entry.end_time}`);
        } catch (error) {
          if (error.code === 'ER_DUP_ENTRY') {
            console.log(`   ⏭️  Skipped: ${entry.day_of_week} ${entry.start_time}-${entry.end_time} (already exists)`);
          } else {
            console.log(`   ❌ Error: ${error.message}`);
          }
        }
      }
    }
    
    connection.end();
    
    console.log('\n🎉 Success! Sample timetable data added for all students!');
    console.log('\n🚀 Students can now login and see their timetable:');
    console.log('   1. Login as any student');
    console.log('   2. Go to student dashboard');
    console.log('   3. View weekly timetable with classes');
    
  } catch (error) {
    console.error('\n❌ Failed to add timetable data:', error.message);
  }
  
  process.exit();
}

addStudentTimetable();
