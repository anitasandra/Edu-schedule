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

    const { name, building, capacity, roomType, isActive } = await request.json();

    if (!name || !building || !capacity || !roomType) {
      return Response.json({ error: 'Name, building, capacity, and room type are required' }, { status: 400 });
    }

    const [result] = await pool.query(
      'UPDATE rooms SET name = ?, building = ?, capacity = ?, room_type = ?, is_active = ? WHERE id = ?',
      [name, building, capacity, roomType, isActive !== false ? 1 : 0, id]
    );

    if (result.affectedRows === 0) {
      return Response.json({ error: 'Room not found' }, { status: 404 });
    }

    return Response.json({
      success: true,
      message: 'Room updated successfully',
      id
    });

  } catch (error) {
    console.error('PUT room error:', error);

    if (error.code === 'ER_DUP_ENTRY') {
      return Response.json({ error: 'Room name already exists' }, { status: 409 });
    }

    return Response.json({ error: 'Failed to update room' }, { status: 500 });
  }
}

export async function DELETE(request, { params }) {
  const { id } = await params;
  
  try {
    const session = await getServerSession(authOptions);

    if (!session || session.user.role !== 'admin') {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Check if room has related timetable entries
    const [timetable] = await pool.query(
      'SELECT COUNT(*) as count FROM timetable WHERE room_id = ?',
      [id]
    );

    if (timetable[0].count > 0) {
      return Response.json(
        { error: 'Cannot delete room with scheduled classes' },
        { status: 400 }
      );
    }

    const [result] = await pool.query(
      'DELETE FROM rooms WHERE id = ?',
      [id]
    );

    if (result.affectedRows === 0) {
      return Response.json({ error: 'Room not found' }, { status: 404 });
    }

    return Response.json({
      success: true,
      message: 'Room deleted successfully'
    });

  } catch (error) {
    console.error('DELETE room error:', error);
    return Response.json({ error: 'Failed to delete room' }, { status: 500 });
  }
}
