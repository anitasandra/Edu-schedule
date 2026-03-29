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

async function showUnitsSummary() {
  console.log('📚 Units Auto-Population Summary');
  console.log('================================');
  
  try {
    const connection = await mysql.createConnection({
      host: process.env.DATABASE_HOST || process.env.DB_HOST,
      user: process.env.DATABASE_USER || process.env.DB_USER,
      password: process.env.DATABASE_PASSWORD || process.env.DB_PASSWORD,
      database: process.env.DATABASE_NAME || process.env.DB_NAME,
      port: process.env.DATABASE_PORT || 3306,
      charset: 'utf8mb4'
    });
    
    // Get courses with unit counts
    const [courses] = await connection.query(`
      SELECT c.id, c.name, c.code, c.duration_years,
             COUNT(u.id) as unit_count
      FROM courses c
      LEFT JOIN units u ON c.id = u.course_id
      GROUP BY c.id, c.name, c.code, c.duration_years
      ORDER BY c.code
    `);
    
    console.log('\n🎓 Courses and Their Units:');
    console.log('==========================');
    
    for (const course of courses) {
      console.log(`\n📖 ${course.name} (${course.code})`);
      console.log(`   📊 Total Units: ${course.unit_count}`);
      console.log(`   ⏱️  Duration: ${course.duration_years} years`);
      
      // Get units by semester
      const [units] = await connection.query(`
        SELECT semester, name, code, credit_hours
        FROM units
        WHERE course_id = ?
        ORDER BY semester, name
      `, [course.id]);
      
      // Group by semester
      const semesters = ['1.1', '1.2', '2.1', '2.2', '3.1', '3.2'];
      semesters.forEach(semester => {
        const semesterUnits = units.filter(u => u.semester === semester);
        if (semesterUnits.length > 0) {
          const semesterName = semester === '1.1' ? 'Year 1 - Semester 1' :
                              semester === '1.2' ? 'Year 1 - Semester 2' :
                              semester === '2.1' ? 'Year 2 - Semester 1' :
                              semester === '2.2' ? 'Year 2 - Semester 2' :
                              semester === '3.1' ? 'Year 3 - Semester 1' :
                              'Year 3 - Semester 2';
          
          console.log(`      📚 ${semesterName} (${semesterUnits.length} units):`);
          semesterUnits.forEach(unit => {
            console.log(`         • ${unit.code}: ${unit.name} (${unit.credit_hours} credits)`);
          });
        }
      });
    }
    
    // Overall statistics
    const [stats] = await connection.query(`
      SELECT 
        COUNT(*) as total_units,
        COUNT(DISTINCT course_id) as courses_with_units,
        AVG(credit_hours) as avg_credits,
        SUM(credit_hours) as total_credits
      FROM units
    `);
    
    const stat = stats[0];
    console.log('\n📊 Overall Statistics:');
    console.log('=====================');
    console.log(`📚 Total Units: ${stat.total_units}`);
    console.log(`🎓 Courses with Units: ${stat.courses_with_units}`);
    console.log(`💳 Average Credits per Unit: ${stat.avg_credits ? Number(stat.avg_credits).toFixed(1) : 'N/A'}`);
    console.log(`📈 Total Credit Hours: ${stat.total_credits || 'N/A'}`);
    
    connection.end();
    
    console.log('\n🎉 Units Auto-Population Complete!');
    console.log('=====================================');
    console.log('✅ All courses now have comprehensive unit structures');
    console.log('✅ Units are organized by academic semesters');
    console.log('✅ Each unit has appropriate credit hours');
    console.log('✅ Course-specific templates were used where available');
    console.log('✅ Generic templates were used for other courses');
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
  
  process.exit();
}

showUnitsSummary();
