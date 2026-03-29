import { getServerSession } from 'next-auth';
import pool from '@/lib/db';

export async function GET(request) {
  try {
    const session = await getServerSession();
    if (!session) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const [rooms] = await pool.query(
      'SELECT * FROM rooms WHERE is_active = true ORDER BY building, name'
    );
    
    return Response.json(rooms);
  } catch (error) {
    console.error('GET rooms error:', error);
    return Response.json({ error: 'Failed to fetch rooms' }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const session = await getServerSession();
    if (!session || session.user.role !== 'admin') {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { name, building, capacity, roomType } = await request.json();
    
    if (!name || !capacity) {
      return Response.json({ error: 'Name and capacity are required' }, { status: 400 });
    }

    const connection = await pool.getConnection();
    await connection.beginTransaction();

    try {
      const [result] = await connection.query(
        'INSERT INTO rooms (name, building, capacity, room_type) VALUES (?, ?, ?, ?)',
        [name, building || null, capacity, roomType || 'lecture_hall']
      );

      await connection.query(
        'INSERT INTO activity_logs (user_id, action, target_table, target_id, details) VALUES (?, ?, ?, ?, ?)',
        [session.user.userId, 'CREATE', 'rooms', result.insertId, `Created room: ${name}`]
      );

      await connection.commit();
      
      return Response.json({ 
        message: 'Room created successfully', 
        roomId: result.insertId 
      }, { status: 201 });

    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }

  } catch (error) {
    console.error('POST rooms error:', error);
    if (error.code === 'ER_DUP_ENTRY') {
      return Response.json({ error: 'Room name already exists' }, { status: 409 });
    }
    return Response.json({ error: 'Failed to create room' }, { status: 500 });
  }
}
