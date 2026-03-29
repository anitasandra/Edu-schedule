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

    const { name, code, courseId, semester, creditHours } = await request.json();

    if (!name || !code || !courseId || !semester || !creditHours) {
      return Response.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const [result] = await pool.query(
      'UPDATE units SET name = ?, code = ?, course_id = ?, semester = ?, credit_hours = ? WHERE id = ?',
      [name, code, courseId, semester, creditHours, id]
    );

    if (result.affectedRows === 0) {
      return Response.json({ error: 'Unit not found' }, { status: 404 });
    }

    return Response.json({
      success: true,
      message: 'Unit updated successfully',
      id
    });

  } catch (error) {
    console.error('PUT unit error:', error);

    if (error.code === 'ER_DUP_ENTRY') {
      return Response.json({ error: 'Unit code already exists' }, { status: 409 });
    }

    return Response.json({ error: 'Failed to update unit' }, { status: 500 });
  }
}

export async function DELETE(request, { params }) {
  const { id } = await params;
  
  try {
    const session = await getServerSession(authOptions);

    if (!session || session.user.role !== 'admin') {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Check if unit has related timetable entries
    const [timetable] = await pool.query(
      'SELECT COUNT(*) as count FROM timetable WHERE unit_id = ?',
      [id]
    );

    if (timetable[0].count > 0) {
      return Response.json(
        { error: 'Cannot delete unit with scheduled classes' },
        { status: 400 }
      );
    }

    const [result] = await pool.query(
      'DELETE FROM units WHERE id = ?',
      [id]
    );

    if (result.affectedRows === 0) {
      return Response.json({ error: 'Unit not found' }, { status: 404 });
    }

    return Response.json({
      success: true,
      message: 'Unit deleted successfully'
    });

  } catch (error) {
    console.error('DELETE unit error:', error);
    return Response.json({ error: 'Failed to delete unit' }, { status: 500 });
  }
}
