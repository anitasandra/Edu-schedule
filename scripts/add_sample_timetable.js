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

async function addSampleTimetable() {
  console.log('📅 Adding Sample Timetable Data');
  console.log('===============================');
  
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
    
    // Start transaction
    await connection.beginTransaction();
    
    try {
      // Add sample units
      const units = [
        { name: 'Introduction to Programming', code: 'CS101', course_id: 3, semester: '1.1', credit_hours: 3 },
        { name: 'Data Structures', code: 'CS102', course_id: 3, semester: '1.1', credit_hours: 4 },
        { name: 'Database Systems', code: 'CS201', course_id: 3, semester: '1.1', credit_hours: 3 },
        { name: 'Web Development', code: 'CS202', course_id: 3, semester: '1.1', credit_hours: 3 },
        { name: 'Computer Networks', code: 'CS301', course_id: 3, semester: '1.1', credit_hours: 4 }
      ];
      
      console.log('\n📚 Adding sample units...');
      for (const unit of units) {
        try {
          const [result] = await connection.query(
            'INSERT INTO units (name, code, course_id, semester, credit_hours) VALUES (?, ?, ?, ?, ?)',
            [unit.name, unit.code, unit.course_id, unit.semester, unit.credit_hours]
          );
          console.log(`   ✅ Added: ${unit.name} (ID: ${result.insertId})`);
        } catch (error) {
          if (error.code === 'ER_DUP_ENTRY') {
            console.log(`   ⏭️  Skipped: ${unit.name} (already exists)`);
          }
        }
      }
      
      // Add sample rooms
      const rooms = [
        { name: 'Computer Lab 1', building: 'Science Building', capacity: 30, room_type: 'lab', is_active: 1 },
        { name: 'Computer Lab 2', building: 'Science Building', capacity: 25, room_type: 'lab', is_active: 1 },
        { name: 'Lecture Hall A', building: 'Main Building', capacity: 100, room_type: 'lecture_hall', is_active: 1 },
        { name: 'Lecture Hall B', building: 'Main Building', capacity: 80, room_type: 'lecture_hall', is_active: 1 },
        { name: 'Tutorial Room 1', building: 'Library Building', capacity: 20, room_type: 'tutorial_room', is_active: 1 }
      ];
      
      console.log('\n🏢 Adding sample rooms...');
      for (const room of rooms) {
        try {
          const [result] = await connection.query(
            'INSERT INTO rooms (name, building, capacity, room_type, is_active) VALUES (?, ?, ?, ?, ?)',
            [room.name, room.building, room.capacity, room.room_type, room.is_active]
          );
          console.log(`   ✅ Added: ${room.name} (ID: ${result.insertId})`);
        } catch (error) {
          if (error.code === 'ER_DUP_ENTRY') {
            console.log(`   ⏭️  Skipped: ${room.name} (already exists)`);
          }
        }
      }
      
      await connection.commit();
      
      console.log('\n🎉 Success! Sample data added!');
      
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.end();
    }
    
  } catch (error) {
    console.error('\n❌ Failed to add sample data:', error.message);
  }
  
  process.exit();
}

addSampleTimetable();
