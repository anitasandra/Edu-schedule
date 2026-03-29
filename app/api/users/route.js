import { getServerSession } from 'next-auth';
import bcrypt from 'bcryptjs';
import pool from '@/lib/db';

export async function GET(request) {
  try {
    const session = await getServerSession();
    if (!session || session.user.role !== 'admin') {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const role = searchParams.get('role');
    
    let query = `
      SELECT u.id, u.name, u.email, u.role, u.created_at,
             s.reg_number, s.semester,
             st.staff_id, st.department,
             c.name as course_name, c.code as course_code
      FROM users u
      LEFT JOIN students s ON u.id = s.user_id
      LEFT JOIN lecturers st ON u.id = st.user_id
      LEFT JOIN courses c ON s.course_id = c.id
    `;
    
    const params = [];
    if (role) {
      query += ' WHERE u.role = ?';
      params.push(role);
    }
    
    query += ' ORDER BY u.created_at DESC';
    
    const [users] = await pool.query(query, params);
    return Response.json(users);
  } catch (error) {
    console.error('GET users error:', error);
    return Response.json({ error: 'Failed to fetch users' }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const session = await getServerSession();
    if (!session || session.user.role !== 'admin') {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { name, email, password, role, regNumber, courseId, semester, staffId, department } = await request.json();
    
    // Validate required fields
    if (!name || !email || !password || !role) {
      return Response.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12);

    // Start transaction
    const connection = await pool.getConnection();
    await connection.beginTransaction();

    try {
      // Create user
      const [userResult] = await connection.query(
        'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
        [name, email, hashedPassword, role]
      );

      const userId = userResult.insertId;

      // Create role-specific profile
      if (role === 'student') {
        if (!regNumber || !courseId || !semester) {
          throw new Error('Student profile fields required');
        }
        await connection.query(
          'INSERT INTO students (user_id, reg_number, course_id, semester) VALUES (?, ?, ?, ?)',
          [userId, regNumber, courseId, semester]
        );
      } else if (role === 'lecturer') {
        if (!staffId || !department) {
          throw new Error('Lecturer profile fields required');
        }
        await connection.query(
          'INSERT INTO lecturers (user_id, staff_id, department) VALUES (?, ?, ?)',
          [userId, staffId, department]
        );
      }

      // Log activity
      await connection.query(
        'INSERT INTO activity_logs (user_id, action, target_table, target_id, details) VALUES (?, ?, ?, ?, ?)',
        [session.user.userId, 'CREATE', 'users', userId, `Created ${role} user: ${name}`]
      );

      await connection.commit();
      
      return Response.json({ 
        message: 'User created successfully', 
        userId 
      }, { status: 201 });

    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }

  } catch (error) {
    console.error('POST users error:', error);
    if (error.code === 'ER_DUP_ENTRY') {
      return Response.json({ error: 'Email already exists' }, { status: 409 });
    }
    return Response.json({ error: 'Failed to create user' }, { status: 500 });
  }
}
