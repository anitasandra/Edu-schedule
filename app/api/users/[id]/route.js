import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import pool from '@/lib/db';
import bcrypt from 'bcryptjs';

export async function PUT(request, { params }) {
  const { id } = await params;
  console.log('PUT route hit with ID:', id);
  
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user.role !== 'admin') {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    if (!id) {
      return Response.json({ error: 'Missing user ID' }, { status: 400 });
    }

    const { name, email, password, role, regNumber, courseId, semester, staffId, department } = await request.json();
    
    // Validate required fields
    if (!name || !email || !role) {
      return Response.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // Start transaction
    const connection = await pool.getConnection();
    await connection.beginTransaction();

    try {
      // Update user basic info
      let updateQuery = 'UPDATE users SET name = ?, email = ?, role = ?';
      let updateParams = [name, email, role];
      
      // Update password if provided
      if (password) {
        const hashedPassword = await bcrypt.hash(password, 12);
        updateQuery += ', password = ?';
        updateParams.push(hashedPassword);
      }
      
      updateQuery += ' WHERE id = ?';
      updateParams.push(id);
      
      await connection.query(updateQuery, updateParams);

      // Update or create role-specific profile
      if (role === 'student') {
        if (!regNumber || !courseId || !semester) {
          throw new Error('Student profile fields required');
        }
        
        // Check if student profile exists
        const [existingStudent] = await connection.query(
          'SELECT * FROM students WHERE user_id = ?',
          [id]
        );
        
        if (existingStudent.length > 0) {
          await connection.query(
            'UPDATE students SET reg_number = ?, course_id = ?, semester = ? WHERE user_id = ?',
            [regNumber, courseId, semester, id]
          );
        } else {
          await connection.query(
            'INSERT INTO students (user_id, reg_number, course_id, semester) VALUES (?, ?, ?, ?)',
            [id, regNumber, courseId, semester]
          );
        }
      } else if (role === 'lecturer') {
        if (!staffId || !department) {
          throw new Error('Lecturer profile fields required');
        }
        
        // Check if lecturer profile exists
        const [existingLecturer] = await connection.query(
          'SELECT * FROM lecturers WHERE user_id = ?',
          [id]
        );
        
        if (existingLecturer.length > 0) {
          await connection.query(
            'UPDATE lecturers SET staff_id = ?, department = ? WHERE user_id = ?',
            [staffId, department, id]
          );
        } else {
          await connection.query(
            'INSERT INTO lecturers (user_id, staff_id, department) VALUES (?, ?, ?)',
            [id, staffId, department]
          );
        }
      }

      await connection.commit();
      
      return Response.json({ 
        success: true,
        message: 'User updated successfully', 
        userId: id 
      });

    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }

  } catch (error) {
    console.error('PUT user error:', error);
    if (error.code === 'ER_DUP_ENTRY') {
      return Response.json({ error: 'Email already exists' }, { status: 409 });
    }
    return Response.json({ 
      success: false,
      error: error.message || 'Failed to update user' 
    }, { status: 500 });
  }
}

export async function DELETE(request, { params }) {
  const { id } = await params;
  console.log('DELETE route hit with ID:', id);
  
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user.role !== 'admin') {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    if (!id) {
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
    if (id == adminUserId) {
      return Response.json({ error: 'Cannot delete your own account' }, { status: 400 });
    }

    const connection = await pool.getConnection();
    await connection.beginTransaction();

    try {
      // Delete role-specific profiles first
      await connection.query('DELETE FROM students WHERE user_id = ?', [id]);
      await connection.query('DELETE FROM lecturers WHERE user_id = ?', [id]);
      
      // Delete the user
      await connection.query('DELETE FROM users WHERE id = ?', [id]);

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
    console.error('DELETE user error:', error);
    return Response.json({ 
      success: false,
      error: error.message || 'Failed to delete user' 
    }, { status: 500 });
  }
}
