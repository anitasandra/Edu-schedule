import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import pool from '@/lib/db';

export async function DELETE(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user.role !== 'admin') {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const connection = await pool.getConnection();
    await connection.beginTransaction();

    try {
      // Get count before deletion
      const [countResult] = await connection.query('SELECT COUNT(*) as count FROM timetable');
      const deletedCount = countResult[0].count;

      // Delete all timetable entries
      await connection.query('DELETE FROM timetable');

      await connection.commit();
      
      connection.end();

      return Response.json({
        success: true,
        message: `Cleared ${deletedCount} timetable entries successfully`,
        deletedCount
      });

    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }

  } catch (error) {
    console.error('Clear timetable error:', error);
    return Response.json({ error: 'Failed to clear timetable' }, { status: 500 });
  }
}
