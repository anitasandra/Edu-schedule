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

async function addSampleCourses() {
  console.log('🎓 Adding Sample Courses');
  console.log('========================');
  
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
    
    // Sample courses to add
    const sampleCourses = [
      {
        name: 'Bachelor of Science in Information Technology',
        code: 'BIT',
        department: 'Computer Science',
        duration_years: 4
      },
      {
        name: 'Bachelor of Business Administration',
        code: 'BBA',
        department: 'Business',
        duration_years: 3
      },
      {
        name: 'Bachelor of Computer Science',
        code: 'BCS',
        department: 'Computer Science',
        duration_years: 4
      },
      {
        name: 'Bachelor of Commerce',
        code: 'BCom',
        department: 'Business',
        duration_years: 3
      },
      {
        name: 'Bachelor of Arts in Communication',
        code: 'BAC',
        department: 'Communication',
        duration_years: 3
      }
    ];
    
    console.log(`📚 Adding ${sampleCourses.length} sample courses...`);
    
    // Insert courses
    for (const course of sampleCourses) {
      const [result] = await connection.query(
        'INSERT INTO courses (name, code, department, duration_years) VALUES (?, ?, ?, ?)',
        [course.name, course.code, course.department, course.duration_years]
      );
      console.log(`   ✅ Added: ${course.name} (ID: ${result.insertId})`);
    }
    
    // Verify courses were added
    const [courses] = await connection.query('SELECT * FROM courses ORDER BY name');
    console.log(`\n🎉 Success! Now have ${courses.length} courses in database:`);
    courses.forEach((course, index) => {
      console.log(`   ${index + 1}. ${course.name} (${course.code})`);
    });
    
    connection.end();
    
    console.log('\n🚀 Your registration page should now show courses!');
    console.log('   Visit: http://localhost:3002/register');
    
  } catch (error) {
    console.error('\n❌ Failed to add courses:', error.message);
    console.error('Error code:', error.code);
    
    if (error.code === 'ER_ACCESS_DENIED_ERROR') {
      console.log('\n💡 Access denied:');
      console.log('1. Check MySQL password in .env.local');
      console.log('2. Try empty password for XAMPP default');
    }
  }
  
  process.exit();
}

addSampleCourses();
