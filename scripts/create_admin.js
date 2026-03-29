const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');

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

async function createAdmin() {
  console.log('👑 Creating Admin User');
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
    
    // Check if admin already exists
    const [existingAdmin] = await connection.query(
      'SELECT * FROM users WHERE role = ? LIMIT 1',
      ['admin']
    );
    
    if (existingAdmin.length > 0) {
      console.log('\n⚠️  Admin user already exists:');
      console.log(`   Email: ${existingAdmin[0].email}`);
      console.log(`   Name: ${existingAdmin[0].name}`);
      console.log('\n💡 If you want to reset the admin password, delete the existing admin first.');
      connection.end();
      process.exit();
    }
    
    // Admin user details
    const adminUser = {
      name: 'System Administrator',
      email: 'admin@eduschedule.edu',
      password: 'admin123',
      role: 'admin'
    };
    
    // Hash password
    const hashedPassword = await bcrypt.hash(adminUser.password, 12);
    
    console.log('\n🔐 Creating admin user...');
    console.log(`   Name: ${adminUser.name}`);
    console.log(`   Email: ${adminUser.email}`);
    console.log(`   Password: ${adminUser.password}`);
    console.log(`   Role: ${adminUser.role}`);
    
    // Insert admin user
    const [result] = await connection.query(
      'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
      [adminUser.name, adminUser.email, hashedPassword, adminUser.role]
    );
    
    console.log(`\n✅ Admin user created successfully!`);
    console.log(`   User ID: ${result.insertId}`);
    
    // Verify admin was created
    const [verifyAdmin] = await connection.query(
      'SELECT id, name, email, role, created_at FROM users WHERE id = ?',
      [result.insertId]
    );
    
    if (verifyAdmin.length > 0) {
      console.log('\n🎯 Admin Details:');
      console.log(`   ID: ${verifyAdmin[0].id}`);
      console.log(`   Name: ${verifyAdmin[0].name}`);
      console.log(`   Email: ${verifyAdmin[0].email}`);
      console.log(`   Role: ${verifyAdmin[0].role}`);
      console.log(`   Created: ${verifyAdmin[0].created_at}`);
    }
    
    connection.end();
    
    console.log('\n🚀 Login Credentials:');
    console.log('   📧 Email: admin@eduschedule.edu');
    console.log('   🔑 Password: admin123');
    console.log('\n🌐 You can now login at: http://localhost:3002/login');
    console.log('   After login, you will be redirected to the admin dashboard.');
    
  } catch (error) {
    console.error('\n❌ Failed to create admin:', error.message);
    console.error('Error code:', error.code);
    
    if (error.code === 'ER_DUP_ENTRY') {
      console.log('\n💡 Admin user already exists with that email.');
    }
  }
  
  process.exit();
}

createAdmin();
