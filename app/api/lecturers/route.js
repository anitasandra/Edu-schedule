import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import pool from '@/lib/db';

export async function GET(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const [lecturers] = await pool.query(`
      SELECT l.*, u.name as user_name, u.email 
      FROM lecturers l 
      JOIN users u ON l.user_id = u.id
      ORDER BY u.name
    `);
    
    return Response.json(lecturers);
  } catch (error) {
    console.error('GET lecturers error:', error);
    return Response.json({ error: 'Failed to fetch lecturers' }, { status: 500 });
  }
}
