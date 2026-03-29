import mysql from 'mysql2/promise';

// Connection pool for API routes
const pool = mysql.createPool({
  host: process.env.DATABASE_HOST || process.env.DB_HOST,
  user: process.env.DATABASE_USER || process.env.DB_USER,
  password: process.env.DATABASE_PASSWORD || process.env.DB_PASSWORD,
  database: process.env.DATABASE_NAME || process.env.DB_NAME,
  port: process.env.DATABASE_PORT || 3307,
  waitForConnections: true,
  connectionLimit: 10,
  charset: 'utf8mb4',
  acquireTimeout: 60000,
  timeout: 60000,
  reconnect: true
});

// Test connection on startup
pool.getConnection()
  .then(connection => {
    console.log('✅ Database connected successfully');
    connection.release();
  })
  .catch(error => {
    console.error('❌ Database connection failed:', error.message);
  });

export default pool;