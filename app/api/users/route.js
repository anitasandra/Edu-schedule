import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import bcrypt from 'bcryptjs';
import pool from '@/lib/db';

export async function GET(request) {
  try {
    const session = await getServerSession(authOptions);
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

      await connection.commit();
      
      return Response.json({ 
        success: true,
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
    return Response.json({ 
      success: false,
      error: 'Failed to create user' 
    }, { status: 500 });
  }
}

export async function DELETE(request) {
  console.log('DELETE hit on main users route');
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user.role !== 'admin') {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Extract user ID from URL
    const url = new URL(request.url);
    const pathSegments = url.pathname.split('/');
    const userId = pathSegments[pathSegments.length - 1];
    
    console.log('Extracted userId from URL:', userId);
    
    if (!userId || userId === 'users') {
      return Response.json({ error: 'User ID required' }, { status: 400 });
    }

    // Get current admin user ID from database to prevent self-deletion
    const [adminUser] = await pool.query(
      'SELECT id FROM users WHERE email = ?',
      [session.user.email]
    );
    
    if (adminUser.length === 0) {
      return Response.json({ error: 'Admin user not found' }, { status: 404 });
    }

    const adminUserId = adminUser[0].id;
    
    // Prevent deletion of self
    if (userId == adminUserId) {
      return Response.json({ error: 'Cannot delete your own account' }, { status: 400 });
    }

    const connection = await pool.getConnection();
    await connection.beginTransaction();

    try {
      // Delete role-specific profiles first
      await connection.query('DELETE FROM students WHERE user_id = ?', [userId]);
      await connection.query('DELETE FROM lecturers WHERE user_id = ?', [userId]);
      
      // Delete the user
      await connection.query('DELETE FROM users WHERE id = ?', [userId]);

      await connection.commit();
      
      return Response.json({ 
        success: true,
        message: 'User deleted successfully' 
      });

    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }

  } catch (error) {
    console.error('DELETE users error:', error);
    return Response.json({ 
      success: false,
      error: error.message || 'Failed to delete user' 
    }, { status: 500 });
  }
}
