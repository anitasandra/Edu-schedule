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

async function checkAdmin() {
  console.log('👑 Checking Admin User');
  console.log('====================');
  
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
    
    // Get admin user
    const [admin] = await connection.query(
      'SELECT id, name, email, role, created_at FROM users WHERE role = ? LIMIT 1',
      ['admin']
    );
    
    if (admin.length > 0) {
      console.log('\n🎯 Admin User Found:');
      console.log(`   ID: ${admin[0].id}`);
      console.log(`   Name: ${admin[0].name}`);
      console.log(`   Email: ${admin[0].email}`);
      console.log(`   Role: ${admin[0].role}`);
      console.log(`   Created: ${admin[0].created_at}`);
      
      console.log('\n🔑 Default Login Credentials:');
      console.log('   📧 Email: admin@eduschedule.edu');
      console.log('   🔑 Password: admin123');
      console.log('\n🌐 Login URL: http://localhost:3002/login');
      console.log('   📋 After login, you will be redirected to the admin dashboard');
      
    } else {
      console.log('\n❌ No admin user found in database');
      console.log('   💡 Run: node scripts/create_admin.js');
    }
    
    connection.end();
    
  } catch (error) {
    console.error('\n❌ Error:', error.message);
  }
  
  process.exit();
}

checkAdmin();
