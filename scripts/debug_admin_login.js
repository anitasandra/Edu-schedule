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

async function debugAdminLogin() {
  console.log('🔍 Debugging Admin Login');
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
    
    // Get admin user
    const [admin] = await connection.query(
      'SELECT * FROM users WHERE role = ? LIMIT 1',
      ['admin']
    );
    
    if (admin.length === 0) {
      console.log('\n❌ No admin user found');
      connection.end();
      process.exit();
    }
    
    const adminUser = admin[0];
    console.log('\n👑 Admin User Found:');
    console.log(`   ID: ${adminUser.id}`);
    console.log(`   Name: ${adminUser.name}`);
    console.log(`   Email: ${adminUser.email}`);
    console.log(`   Role: ${adminUser.role}`);
    console.log(`   Password Hash: ${adminUser.password.substring(0, 20)}...`);
    
    // Test password verification
    const testPassword = 'admin123';
    console.log(`\n🔐 Testing Password: "${testPassword}"`);
    
    const isValid = await bcrypt.compare(testPassword, adminUser.password);
    console.log(`   Password Valid: ${isValid ? '✅ YES' : '❌ NO'}`);
    
    if (!isValid) {
      console.log('\n💡 Password mismatch detected!');
      console.log('   The stored password hash does not match "admin123"');
      
      // Show what the hash should be
      const correctHash = await bcrypt.hash(testPassword, 12);
      console.log(`   Correct hash should be: ${correctHash.substring(0, 20)}...`);
      console.log(`   Current hash is:    ${adminUser.password.substring(0, 20)}...`);
      
      console.log('\n🔧 Fixing admin password...');
      const [updateResult] = await connection.query(
        'UPDATE users SET password = ? WHERE id = ?',
        [correctHash, adminUser.id]
      );
      console.log(`   ✅ Password updated: ${updateResult.affectedRows} row(s) affected`);
      
      // Test again
      const isValidAfterFix = await bcrypt.compare(testPassword, correctHash);
      console.log(`   Password Valid After Fix: ${isValidAfterFix ? '✅ YES' : '❌ NO'}`);
    }
    
    connection.end();
    
    console.log('\n🎯 Login Credentials:');
    console.log('   📧 Email: admin@eduschedule.edu');
    console.log('   🔑 Password: admin123');
    console.log('   🎭 Role: admin');
    console.log('\n🌐 Try logging in again at: http://localhost:3002/login');
    
  } catch (error) {
    console.error('\n❌ Debug failed:', error.message);
  }
  
  process.exit();
}

debugAdminLogin();
