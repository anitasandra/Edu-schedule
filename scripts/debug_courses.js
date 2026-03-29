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

async function debugCourses() {
  console.log('🔍 Debugging Courses API');
  console.log('========================');
  
  try {
    // Test database connection
    console.log('\n📋 Environment Variables:');
    console.log('DATABASE_HOST:', process.env.DATABASE_HOST || 'NOT SET');
    console.log('DATABASE_USER:', process.env.DATABASE_USER || 'NOT SET');
    console.log('DATABASE_NAME:', process.env.DATABASE_NAME || 'NOT SET');
    console.log('DATABASE_PORT:', process.env.DATABASE_PORT || 'NOT SET');
    console.log('DATABASE_PASSWORD:', process.env.DATABASE_PASSWORD ? '*** SET ***' : 'NOT SET');
    
    // Create connection
    const connection = await mysql.createConnection({
      host: process.env.DATABASE_HOST || process.env.DB_HOST,
      user: process.env.DATABASE_USER || process.env.DB_USER,
      password: process.env.DATABASE_PASSWORD || process.env.DB_PASSWORD,
      database: process.env.DATABASE_NAME || process.env.DB_NAME,
      port: process.env.DATABASE_PORT || 3306,
      charset: 'utf8mb4'
    });
    
    console.log('\n✅ Database connected successfully!');
    
    // Check if courses table exists
    const [tables] = await connection.query('SHOW TABLES LIKE "courses"');
    console.log(`📊 Courses table exists: ${tables.length > 0 ? 'YES' : 'NO'}`);
    
    if (tables.length > 0) {
      // Check courses data
      const [courses] = await connection.query('SELECT * FROM courses ORDER BY name');
      console.log(`\n📚 Found ${courses.length} courses in database:`);
      
      if (courses.length > 0) {
        courses.forEach((course, index) => {
          console.log(`   ${index + 1}. ${course.name} (${course.code}) - ID: ${course.id}`);
        });
      } else {
        console.log('   No courses found in database');
        console.log('   💡 Run "npm run seed" to add sample courses');
      }
    } else {
      console.log('❌ Courses table does not exist');
      console.log('   💡 Import database schema first');
    }
    
    connection.end();
    
    console.log('\n🎯 Next Steps:');
    console.log('1. If no courses exist, run: npm run seed');
    console.log('2. If table doesn\'t exist, import schema first');
    console.log('3. Check API endpoint: GET /api/courses');
    
  } catch (error) {
    console.error('\n❌ Debug failed:', error.message);
    console.error('Error code:', error.code);
    
    if (error.code === 'ECONNREFUSED') {
      console.log('\n💡 Database connection failed:');
      console.log('1. Ensure XAMPP MySQL service is running');
      console.log('2. Check database credentials in .env.local');
    }
  }
  
  process.exit();
}

debugCourses();
