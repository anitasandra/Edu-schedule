import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import pool from '@/lib/db';

export async function PUT(request, { params }) {
  const { id } = await params;
  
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
      'UPDATE courses SET name = ?, code = ?, department = ?, duration_years = ? WHERE id = ?',
      [name, code, department || null, duration_years || 4, id]
    );

    if (result.affectedRows === 0) {
      return Response.json({ error: 'Course not found' }, { status: 404 });
    }

    return Response.json({
      success: true,
      message: 'Course updated successfully',
      id
    });

  } catch (error) {
    console.error('PUT course error:', error);

    if (error.code === 'ER_DUP_ENTRY') {
      return Response.json(
        { error: 'Course code already exists' },
        { status: 409 }
      );
    }

    return Response.json(
      { error: 'Failed to update course' },
      { status: 500 }
    );
  }
}

export async function DELETE(request, { params }) {
  const { id } = await params;
  
  try {
    const session = await getServerSession(authOptions);

    if (!session || session.user.role !== 'admin') {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Check if course has related students
    const [students] = await pool.query(
      'SELECT COUNT(*) as count FROM students WHERE course_id = ?',
      [id]
    );

    if (students[0].count > 0) {
      return Response.json(
        { error: 'Cannot delete course with enrolled students' },
        { status: 400 }
      );
    }

    // Check if course has related timetable entries
    const [timetable] = await pool.query(
      'SELECT COUNT(*) as count FROM timetable WHERE course_id = ?',
      [id]
    );

    if (timetable[0].count > 0) {
      return Response.json(
        { error: 'Cannot delete course with scheduled classes' },
        { status: 400 }
      );
    }

    const [result] = await pool.query(
      'DELETE FROM courses WHERE id = ?',
      [id]
    );

    if (result.affectedRows === 0) {
      return Response.json({ error: 'Course not found' }, { status: 404 });
    }

    return Response.json({
      success: true,
      message: 'Course deleted successfully'
    });

  } catch (error) {
    console.error('DELETE course error:', error);
    return Response.json(
      { error: 'Failed to delete course' },
      { status: 500 }
    );
  }
}
