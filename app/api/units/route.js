import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import pool from '@/lib/db';

export async function GET(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const courseId = searchParams.get('courseId');
    const semester = searchParams.get('semester');
    
    let query = `
      SELECT u.*, c.name as course_name, c.code as course_code
      FROM units u
      JOIN courses c ON u.course_id = c.id
    `;
    
    const params = [];
    const conditions = [];
    
    if (courseId) {
      conditions.push('u.course_id = ?');
      params.push(courseId);
    }
    
    if (semester) {
      conditions.push('u.semester = ?');
      params.push(semester);
    }
    
    if (conditions.length > 0) {
      query += ' WHERE ' + conditions.join(' AND ');
    }
    
    query += ' ORDER BY c.name, u.semester, u.name';
    
    const [units] = await pool.query(query, params);
    return Response.json(units);
  } catch (error) {
    console.error('GET units error:', error);
    return Response.json({ error: 'Failed to fetch units' }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user.role !== 'admin') {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { name, code, courseId, semester, creditHours } = await request.json();
    
    if (!name || !code || !courseId || !semester || !creditHours) {
      return Response.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const [result] = await pool.query(
      'INSERT INTO units (name, code, course_id, semester, credit_hours) VALUES (?, ?, ?, ?, ?)',
      [name, code, courseId, semester, creditHours]
    );

    return Response.json({ 
      success: true,
      message: 'Unit created successfully', 
      id: result.insertId 
    }, { status: 201 });

  } catch (error) {
    console.error('POST units error:', error);
    if (error.code === 'ER_DUP_ENTRY') {
      return Response.json({ error: 'Unit code already exists' }, { status: 409 });
    }
    return Response.json({ error: 'Failed to create unit' }, { status: 500 });
  }
}
