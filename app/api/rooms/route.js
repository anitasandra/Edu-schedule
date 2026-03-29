import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import pool from '@/lib/db';

export async function GET(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const [rooms] = await pool.query(
      'SELECT * FROM rooms ORDER BY building, name'
    );
    
    return Response.json(rooms);
  } catch (error) {
    console.error('GET rooms error:', error);
    return Response.json({ error: 'Failed to fetch rooms' }, { status: 500 });
  }
}

export async function POST(request) {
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
      'INSERT INTO rooms (name, building, capacity, room_type, is_active) VALUES (?, ?, ?, ?, ?)',
      [name, building, capacity, roomType, isActive !== false ? 1 : 0]
    );

    return Response.json({ 
      success: true,
      message: 'Room created successfully', 
      id: result.insertId 
    }, { status: 201 });

  } catch (error) {
    console.error('POST rooms error:', error);
    if (error.code === 'ER_DUP_ENTRY') {
      return Response.json({ error: 'Room name already exists' }, { status: 409 });
    }
    return Response.json({ error: 'Failed to create room' }, { status: 500 });
  }
}
