import { getServerSession } from 'next-auth';
import pool from '@/lib/db';

export async function GET(request) {
  try {
    const session = await getServerSession();
    if (!session) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const [courses] = await pool.query(
      'SELECT * FROM courses ORDER BY name'
    );
    
    return Response.json(courses);
  } catch (error) {
    console.error('GET courses error:', error);
    return Response.json({ error: 'Failed to fetch courses' }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const session = await getServerSession();
    if (!session || session.user.role !== 'admin') {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { name, code, department, durationYears } = await request.json();
    
    if (!name || !code) {
      return Response.json({ error: 'Name and code are required' }, { status: 400 });
    }

    const connection = await pool.getConnection();
    await connection.beginTransaction();

    try {
      const [result] = await connection.query(
        'INSERT INTO courses (name, code, department, duration_years) VALUES (?, ?, ?, ?)',
        [name, code, department || null, durationYears || 3]
      );

      await connection.query(
        'INSERT INTO activity_logs (user_id, action, target_table, target_id, details) VALUES (?, ?, ?, ?, ?)',
        [session.user.userId, 'CREATE', 'courses', result.insertId, `Created course: ${name}`]
      );

      await connection.commit();
      
      return Response.json({ 
        message: 'Course created successfully', 
        courseId: result.insertId 
      }, { status: 201 });

    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }

  } catch (error) {
    console.error('POST courses error:', error);
    if (error.code === 'ER_DUP_ENTRY') {
      return Response.json({ error: 'Course code already exists' }, { status: 409 });
    }
    return Response.json({ error: 'Failed to create course' }, { status: 500 });
  }
}
