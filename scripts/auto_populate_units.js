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

// Course-specific unit templates
const courseUnits = {
  // Computer Science / IT Courses
  'BIT': {
    '1.1': [
      { name: 'Introduction to Computer Science', code: 'CS101', creditHours: 3 },
      { name: 'Introduction to Programming', code: 'CS102', creditHours: 4 },
      { name: 'Mathematics for Computing', code: 'MATH101', creditHours: 3 },
      { name: 'Communication Skills', code: 'COMM101', creditHours: 2 },
      { name: 'Introduction to Information Systems', code: 'IS101', creditHours: 3 }
    ],
    '1.2': [
      { name: 'Data Structures and Algorithms', code: 'CS201', creditHours: 4 },
      { name: 'Discrete Mathematics', code: 'MATH201', creditHours: 3 },
      { name: 'Web Development Fundamentals', code: 'WEB101', creditHours: 3 },
      { name: 'Database Management Systems', code: 'DB101', creditHours: 3 },
      { name: 'Computer Organization', code: 'CS202', creditHours: 3 }
    ],
    '2.1': [
      { name: 'Object-Oriented Programming', code: 'CS301', creditHours: 4 },
      { name: 'Operating Systems', code: 'CS302', creditHours: 3 },
      { name: 'Software Engineering', code: 'SE301', creditHours: 3 },
      { name: 'Computer Networks', code: 'CN301', creditHours: 3 },
      { name: 'Statistics for Computing', code: 'STAT301', creditHours: 3 }
    ],
    '2.2': [
      { name: 'Advanced Web Development', code: 'WEB201', creditHours: 3 },
      { name: 'Database Systems Design', code: 'DB201', creditHours: 3 },
      { name: 'Algorithm Analysis', code: 'CS303', creditHours: 3 },
      { name: 'Information Security', code: 'SEC301', creditHours: 3 },
      { name: 'Project Management', code: 'PM301', creditHours: 2 }
    ],
    '3.1': [
      { name: 'Mobile Application Development', code: 'MOB301', creditHours: 3 },
      { name: 'Cloud Computing', code: 'CC301', creditHours: 3 },
      { name: 'Machine Learning Fundamentals', code: 'ML301', creditHours: 3 },
      { name: 'Software Testing', code: 'QA301', creditHours: 2 },
      { name: 'Research Methodology', code: 'RES301', creditHours: 2 }
    ],
    '3.2': [
      { name: 'Artificial Intelligence', code: 'AI301', creditHours: 3 },
      { name: 'Big Data Analytics', code: 'BDA301', creditHours: 3 },
      { name: 'Cybersecurity', code: 'CYB301', creditHours: 3 },
      { name: 'Enterprise Systems', code: 'ES301', creditHours: 3 },
      { name: 'Industrial Attachment/Internship', code: 'INT301', creditHours: 6 }
    ]
  },
  'BCS': {
    '1.1': [
      { name: 'Introduction to Computer Science', code: 'BCS101', creditHours: 3 },
      { name: 'Programming Fundamentals', code: 'BCS102', creditHours: 4 },
      { name: 'Calculus I', code: 'MATH102', creditHours: 3 },
      { name: 'Digital Logic Design', code: 'DLD101', creditHours: 3 },
      { name: 'Academic Writing', code: 'ENG101', creditHours: 2 }
    ],
    '1.2': [
      { name: 'Data Structures', code: 'BCS201', creditHours: 4 },
      { name: 'Linear Algebra', code: 'MATH201', creditHours: 3 },
      { name: 'Computer Architecture', code: 'CA201', creditHours: 3 },
      { name: 'Web Technologies', code: 'WEB102', creditHours: 3 },
      { name: 'Discrete Structures', code: 'DS201', creditHours: 3 }
    ],
    '2.1': [
      { name: 'Algorithms and Complexity', code: 'BCS301', creditHours: 4 },
      { name: 'Operating Systems Principles', code: 'OS301', creditHours: 3 },
      { name: 'Database Systems', code: 'DB301', creditHours: 3 },
      { name: 'Computer Networks', code: 'CN302', creditHours: 3 },
      { name: 'Probability and Statistics', code: 'STAT302', creditHours: 3 }
    ],
    '2.2': [
      { name: 'Software Engineering', code: 'SE302', creditHours: 3 },
      { name: 'Theory of Computation', code: 'TC301', creditHours: 3 },
      { name: 'Information Security', code: 'SEC302', creditHours: 3 },
      { name: 'Human-Computer Interaction', code: 'HCI301', creditHours: 2 },
      { name: 'Professional Ethics', code: 'ETH301', creditHours: 2 }
    ],
    '3.1': [
      { name: 'Distributed Systems', code: 'DS302', creditHours: 3 },
      { name: 'Machine Learning', code: 'ML302', creditHours: 3 },
      { name: 'Cloud Computing Architecture', code: 'CC302', creditHours: 3 },
      { name: 'Mobile Computing', code: 'MOB302', creditHours: 3 },
      { name: 'Technical Writing', code: 'TECH301', creditHours: 2 }
    ],
    '3.2': [
      { name: 'Artificial Intelligence', code: 'AI302', creditHours: 3 },
      { name: 'Big Data Technologies', code: 'BDT301', creditHours: 3 },
      { name: 'Blockchain Technology', code: 'BC301', creditHours: 3 },
      { name: 'Computer Graphics', code: 'CG301', creditHours: 3 },
      { name: 'Final Year Project', code: 'FYP301', creditHours: 6 }
    ]
  },
  // Business Courses
  'BBA': {
    '1.1': [
      { name: 'Introduction to Business', code: 'BBA101', creditHours: 3 },
      { name: 'Business Mathematics', code: 'BM101', creditHours: 3 },
      { name: 'Principles of Management', code: 'MGMT101', creditHours: 3 },
      { name: 'Business Communication', code: 'BCOM101', creditHours: 2 },
      { name: 'Introduction to Economics', code: 'ECO101', creditHours: 3 }
    ],
    '1.2': [
      { name: 'Financial Accounting', code: 'ACC101', creditHours: 3 },
      { name: 'Business Statistics', code: 'STAT101', creditHours: 3 },
      { name: 'Marketing Principles', code: 'MKT101', creditHours: 3 },
      { name: 'Business Law', code: 'LAW101', creditHours: 3 },
      { name: 'Information Technology in Business', code: 'IT101', creditHours: 2 }
    ],
    '2.1': [
      { name: 'Managerial Accounting', code: 'ACC201', creditHours: 3 },
      { name: 'Financial Management', code: 'FIN201', creditHours: 3 },
      { name: 'Human Resource Management', code: 'HRM201', creditHours: 3 },
      { name: 'Operations Management', code: 'OM201', creditHours: 3 },
      { name: 'Business Research Methods', code: 'RES201', creditHours: 2 }
    ],
    '2.2': [
      { name: 'Strategic Management', code: 'SM201', creditHours: 3 },
      { name: 'International Business', code: 'IB201', creditHours: 3 },
      { name: 'Entrepreneurship', code: 'ENT201', creditHours: 3 },
      { name: 'Supply Chain Management', code: 'SCM201', creditHours: 3 },
      { name: 'Business Ethics', code: 'ETH201', creditHours: 2 }
    ],
    '3.1': [
      { name: 'Digital Marketing', code: 'DM201', creditHours: 3 },
      { name: 'E-Commerce', code: 'EC201', creditHours: 3 },
      { name: 'Investment Analysis', code: 'INV201', creditHours: 3 },
      { name: 'Leadership Development', code: 'LD201', creditHours: 2 },
      { name: 'Business Analytics', code: 'BA201', creditHours: 3 }
    ],
    '3.2': [
      { name: 'Risk Management', code: 'RM201', creditHours: 3 },
      { name: 'Corporate Governance', code: 'CG201', creditHours: 3 },
      { name: 'Business Consulting', code: 'BC201', creditHours: 3 },
      { name: 'Innovation Management', code: 'IM201', creditHours: 3 },
      { name: 'Business Internship', code: 'INT201', creditHours: 6 }
    ]
  }
};

// Generic template for courses not specifically defined
const genericCourseUnits = {
  '1.1': [
    { name: 'Introduction to [Course]', code: '[COURSE]101', creditHours: 3 },
    { name: 'Foundations of [Course]', code: '[COURSE]102', creditHours: 3 },
    { name: 'Mathematics for [Course]', code: 'MATH101', creditHours: 3 },
    { name: 'Communication Skills', code: 'COMM101', creditHours: 2 },
    { name: 'Computer Applications', code: 'COMP101', creditHours: 2 }
  ],
  '1.2': [
    { name: '[Course] Fundamentals I', code: '[COURSE]201', creditHours: 3 },
    { name: '[Course] Fundamentals II', code: '[COURSE]202', creditHours: 3 },
    { name: 'Statistics for [Course]', code: 'STAT201', creditHours: 3 },
    { name: 'Professional Ethics', code: 'ETH101', creditHours: 2 },
    { name: 'Research Methods', code: 'RES101', creditHours: 2 }
  ],
  '2.1': [
    { name: 'Advanced [Course] I', code: '[COURSE]301', creditHours: 3 },
    { name: 'Advanced [Course] II', code: '[COURSE]302', creditHours: 3 },
    { name: 'Project Management', code: 'PM101', creditHours: 2 },
    { name: '[Course] Applications', code: '[COURSE]303', creditHours: 3 },
    { name: 'Data Analysis', code: 'DA301', creditHours: 3 }
  ],
  '2.2': [
    { name: 'Specialized [Course] I', code: '[COURSE]401', creditHours: 3 },
    { name: 'Specialized [Course] II', code: '[COURSE]402', creditHours: 3 },
    { name: 'Industry Practices', code: 'IND201', creditHours: 2 },
    { name: '[Course] Systems', code: '[COURSE]403', creditHours: 3 },
    { name: 'Quality Management', code: 'QM201', creditHours: 2 }
  ],
  '3.1': [
    { name: 'Professional [Course] I', code: '[COURSE]501', creditHours: 3 },
    { name: 'Professional [Course] II', code: '[COURSE]502', creditHours: 3 },
    { name: 'Innovation in [Course]', code: '[COURSE]503', creditHours: 3 },
    { name: 'Consulting Skills', code: 'CS201', creditHours: 2 },
    { name: 'Advanced Topics', code: '[COURSE]504', creditHours: 3 }
  ],
  '3.2': [
    { name: 'Capstone Project I', code: '[COURSE]601', creditHours: 3 },
    { name: 'Capstone Project II', code: '[COURSE]602', creditHours: 3 },
    { name: 'Industry Internship', code: 'INT301', creditHours: 6 },
    { name: 'Professional Development', code: 'PD201', creditHours: 2 },
    { name: 'Emerging Technologies', code: '[COURSE]603', creditHours: 3 }
  ]
};

async function autoPopulateUnits() {
  console.log('📚 Auto-Populating Units for All Courses');
  console.log('==========================================');
  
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
    
    // Get all courses
    const [courses] = await connection.query('SELECT * FROM courses ORDER BY code');
    console.log(`\n📋 Found ${courses.length} courses`);
    
    // Check existing units
    const [existingUnits] = await connection.query('SELECT COUNT(*) as count FROM units');
    console.log(`📊 Existing units: ${existingUnits[0].count}`);
    
    let totalUnitsAdded = 0;
    let coursesProcessed = 0;
    
    for (const course of courses) {
      console.log(`\n🎓 Processing: ${course.name} (${course.code})`);
      
      // Check if course already has units
      const [courseUnitsCount] = await connection.query(
        'SELECT COUNT(*) as count FROM units WHERE course_id = ?',
        [course.id]
      );
      
      if (courseUnitsCount[0].count > 0) {
        console.log(`   ⏭️  Skipping - Already has ${courseUnitsCount[0].count} units`);
        continue;
      }
      
      // Get units template for this course
      let unitsTemplate = courseUnits[course.code];
      
      // If no specific template, use generic
      if (!unitsTemplate) {
        console.log(`   📝 Using generic template for ${course.code}`);
        unitsTemplate = genericCourseUnits;
      }
      
      let unitsAddedForCourse = 0;
      
      // Add units for each semester
      for (const [semester, semesterUnits] of Object.entries(unitsTemplate)) {
        for (const unitTemplate of semesterUnits) {
          try {
            // Replace placeholders for generic template
            let unitName = unitTemplate.name;
            let unitCode = unitTemplate.code;
            
            if (unitCode.includes('[COURSE]')) {
              unitCode = unitCode.replace('[COURSE]', course.code);
            }
            
            if (unitName.includes('[Course]')) {
              unitName = unitName.replace('[Course]', course.name);
            }
            
            // Insert unit
            const [result] = await connection.query(
              'INSERT INTO units (name, code, course_id, semester, credit_hours) VALUES (?, ?, ?, ?, ?)',
              [unitName, unitCode, course.id, semester, unitTemplate.creditHours]
            );
            
            console.log(`   ✅ Added: ${unitCode} - ${unitName} (${unitTemplate.creditHours} credits)`);
            unitsAddedForCourse++;
            
          } catch (error) {
            if (error.code === 'ER_DUP_ENTRY') {
              console.log(`   ⏭️  Skipped: ${unitTemplate.code} (already exists)`);
            } else {
              console.log(`   ❌ Error: ${error.message}`);
            }
          }
        }
      }
      
      console.log(`   📊 Total units added for ${course.code}: ${unitsAddedForCourse}`);
      totalUnitsAdded += unitsAddedForCourse;
      coursesProcessed++;
    }
    
    // Get final unit count
    const [finalUnits] = await connection.query('SELECT COUNT(*) as count FROM units');
    
    connection.end();
    
    console.log('\n🎉 Auto-population completed!');
    console.log('==========================================');
    console.log(`📊 Courses processed: ${coursesProcessed}`);
    console.log(`📚 Total units added: ${totalUnitsAdded}`);
    console.log(`📈 Final units count: ${finalUnits[0].count}`);
    console.log('\n🚀 Units are now available for management in the admin dashboard!');
    console.log('   1. Go to Admin Dashboard → Units tab');
    console.log('   2. Click on any course to see its units');
    console.log('   3. Units are organized by semester');
    
  } catch (error) {
    console.error('\n❌ Failed to auto-populate units:', error.message);
  }
  
  process.exit();
}

autoPopulateUnits();
