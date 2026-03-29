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

async function checkCoursesTable() {
  try {
    const connection = await mysql.createConnection({
      host: process.env.DATABASE_HOST || process.env.DB_HOST,
      user: process.env.DATABASE_USER || process.env.DB_USER,
      password: process.env.DATABASE_PASSWORD || process.env.DB_PASSWORD,
      database: process.env.DATABASE_NAME || process.env.DB_NAME,
      port: process.env.DATABASE_PORT || 3306,
      charset: 'utf8mb4'
    });
    
    console.log('✅ Database connected!');
    
    // Check courses table structure
    const [courses] = await connection.query('DESCRIBE courses');
    console.log('\n📚 Courses table structure:');
    courses.forEach(col => console.log(`   ${col.Field}: ${col.Type}`));
    
    // Check existing data
    const [existingCourses] = await connection.query('SELECT * FROM courses LIMIT 3');
    console.log('\n📋 Sample courses data:');
    existingCourses.forEach((course, index) => {
      console.log(`   ${index + 1}. ${JSON.stringify(course)}`);
    });
    
    connection.end();
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
  process.exit();
}

checkCoursesTable();
