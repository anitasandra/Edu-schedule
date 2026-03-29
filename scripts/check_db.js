import pool from '../lib/db.js';

async function checkDatabase() {
  try {
    console.log('🔍 Checking database connection...');
    
    // Test basic connection
    const [result] = await pool.query('SELECT 1 as test');
    console.log('✅ Database connection successful');
    
    // Check if tables exist
    const [tables] = await pool.query('SHOW TABLES');
    console.log(`📊 Found ${tables.length} tables:`);
    tables.forEach(table => {
      console.log(`   - ${Object.values(table)[0]}`);
    });
    
    // Check user count
    const [users] = await pool.query('SELECT COUNT(*) as count FROM users');
    console.log(`👥 Total users: ${users[0].count}`);
    
    // Check course count
    const [courses] = await pool.query('SELECT COUNT(*) as count FROM courses');
    console.log(`📚 Total courses: ${courses[0].count}`);
    
    // Check timetable entries
    const [timetable] = await pool.query('SELECT COUNT(*) as count FROM timetable');
    console.log(`📅 Total timetable entries: ${timetable[0].count}`);
    
    console.log('\n✅ Database check completed successfully!');
    
  } catch (error) {
    console.error('❌ Database check failed:', error.message);
    
    if (error.code === 'ECONNREFUSED') {
      console.log('\n💡 Troubleshooting tips:');
      console.log('1. Ensure MySQL server is running');
      console.log('2. Check credentials in .env.local');
      console.log('3. Verify database name is "eduschedule"');
    }
  } finally {
    process.exit();
  }
}

checkDatabase();
