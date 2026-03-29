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

async function checkTablesSchema() {
  console.log('🔍 Checking Database Table Schemas');
  console.log('=====================================');
  
  try {
    const connection = await mysql.createConnection({
      host: process.env.DATABASE_HOST || process.env.DB_HOST,
      user: process.env.DATABASE_USER || process.env.DB_USER,
      password: process.env.DATABASE_PASSWORD || process.env.DB_PASSWORD,
      database: process.env.DATABASE_NAME || process.env.DB_NAME,
      port: process.env.DATABASE_PORT || 3306,
      charset: 'utf8mb4'
    });
    
    console.log('✅ Database connected successfully!');
    
    // Check students table structure
    console.log('\n📚 Students Table Structure:');
    try {
      const [students] = await connection.query('DESCRIBE students');
      students.forEach(column => {
        console.log(`   • ${column.Field}: ${column.Type} (${column.Null === 'YES' ? 'NULL' : 'NOT NULL'})`);
      });
    } catch (error) {
      console.log('   ❌ Students table not found or error:', error.message);
    }
    
    // Check lecturers table structure
    console.log('\n👨‍🏫 Lecturers Table Structure:');
    try {
      const [lecturers] = await connection.query('DESCRIBE lecturers');
      lecturers.forEach(column => {
        console.log(`   • ${column.Field}: ${column.Type} (${column.Null === 'YES' ? 'NULL' : 'NOT NULL'})`);
      });
    } catch (error) {
      console.log('   ❌ Lecturers table not found or error:', error.message);
    }
    
    // Check users table structure
    console.log('\n👥 Users Table Structure:');
    try {
      const [users] = await connection.query('DESCRIBE users');
      users.forEach(column => {
        console.log(`   • ${column.Field}: ${column.Type} (${column.Null === 'YES' ? 'NULL' : 'NOT NULL'})`);
      });
    } catch (error) {
      console.log('   ❌ Users table not found or error:', error.message);
    }
    
    // Check courses table structure
    console.log('\n📖 Courses Table Structure:');
    try {
      const [courses] = await connection.query('DESCRIBE courses');
      courses.forEach(column => {
        console.log(`   • ${column.Field}: ${column.Type} (${column.Null === 'YES' ? 'NULL' : 'NOT NULL'})`);
      });
    } catch (error) {
      console.log('   ❌ Courses table not found or error:', error.message);
    }
    
    // Check units table structure
    console.log('\n📝 Units Table Structure:');
    try {
      const [units] = await connection.query('DESCRIBE units');
      units.forEach(column => {
        console.log(`   • ${column.Field}: ${column.Type} (${column.Null === 'YES' ? 'NULL' : 'NOT NULL'})`);
      });
    } catch (error) {
      console.log('   ❌ Units table not found or error:', error.message);
    }
    
    // Check rooms table structure
    console.log('\n🏢 Rooms Table Structure:');
    try {
      const [rooms] = await connection.query('DESCRIBE rooms');
      rooms.forEach(column => {
        console.log(`   • ${column.Field}: ${column.Type} (${column.Null === 'YES' ? 'NULL' : 'NOT NULL'})`);
      });
    } catch (error) {
      console.log('   ❌ Rooms table not found or error:', error.message);
    }
    
    // Check timetable table structure
    console.log('\n📅 Timetable Table Structure:');
    try {
      const [timetable] = await connection.query('DESCRIBE timetable');
      timetable.forEach(column => {
        console.log(`   • ${column.Field}: ${column.Type} (${column.Null === 'YES' ? 'NULL' : 'NOT NULL'})`);
      });
    } catch (error) {
      console.log('   ❌ Timetable table not found or error:', error.message);
    }
    
    connection.end();
    console.log('\n🎉 Schema check completed!');
    
  } catch (error) {
    console.error('\n❌ Failed to check schema:', error.message);
  }
  
  process.exit();
}

checkTablesSchema();
