import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import pool from '@/lib/db';

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const [courses] = await pool.query(
      'SELECT * FROM courses ORDER BY name'
    );
    
    return Response.json(courses);
  } catch (error) {
    console.error('GET courses error:', error);
    return Response.json(
      { error: 'Failed to fetch courses' },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || session.user.role !== 'admin') {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { name, code, department, duration_years } = await request.json();

    if (!name || !code) {
      return Response.json(
        { error: 'Name and code are required' },
        { status: 400 }
      );
    }

    const [result] = await pool.query(
      'INSERT INTO courses (name, code, department, duration_years) VALUES (?, ?, ?, ?)',
      [name, code, department || null, duration_years || 4]
    );

    return Response.json({
      success: true,
      message: 'Course created successfully',
      id: result.insertId
    }, { status: 201 });

  } catch (error) {
    console.error('POST courses error:', error);

    if (error.code === 'ER_DUP_ENTRY') {
      return Response.json(
        { error: 'Course code already exists' },
        { status: 409 }
      );
    }

    return Response.json(
      { error: 'Failed to create course' },
      { status: 500 }
    );
  }
}