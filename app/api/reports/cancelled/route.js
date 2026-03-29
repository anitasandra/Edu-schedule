import { getServerSession } from 'next-auth';
import pool from '@/lib/db';
import * as XLSX from 'xlsx';

export async function GET(request) {
  try {
    const session = await getServerSession();
    if (!session || session.user.role !== 'admin') {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const format = searchParams.get('format') || 'json';
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    const courseId = searchParams.get('courseId');
    const semester = searchParams.get('semester');

    let query = `
      SELECT cs.*, t.day_of_week, t.start_time, t.end_time,
             u.name as unit_name, u.code as unit_code,
             lec.user_id as lecturer_user_id,
             luser.name as lecturer_name,
             r.name as room_name,
             c.name as course_name, c.code as course_code,
             canceler.name as cancelled_by_name
      FROM class_sessions cs
      JOIN timetable t ON cs.timetable_id = t.id
      JOIN units u ON t.unit_id = u.id
      JOIN lecturers lec ON t.lecturer_id = lec.id
      JOIN users luser ON lec.user_id = luser.id
      JOIN rooms r ON t.room_id = r.id
      JOIN courses c ON t.course_id = c.id
      LEFT JOIN users canceler ON cs.cancelled_by = canceler.id
      WHERE cs.status = 'cancelled'
    `;

    const params = [];

    if (startDate) {
      query += ' AND cs.session_date >= ?';
      params.push(startDate);
    }

    if (endDate) {
      query += ' AND cs.session_date <= ?';
      params.push(endDate);
    }

    if (courseId) {
      query += ' AND t.course_id = ?';
      params.push(courseId);
    }

    if (semester) {
      query += ' AND t.semester = ?';
      params.push(semester);
    }

    query += ' ORDER BY cs.session_date DESC, t.start_time';

    const [cancelledClasses] = await pool.query(query, params);

    if (format === 'excel') {
      // Create Excel workbook
      const wb = XLSX.utils.book_new();
      
      // Prepare data for Excel
      const excelData = cancelledClasses.map(cls => ({
        'Date': cls.session_date,
        'Day': cls.day_of_week,
        'Unit Code': cls.unit_code,
        'Unit Name': cls.unit_name,
        'Course Code': cls.course_code,
        'Course Name': cls.course_name,
        'Semester': cls.semester,
        'Lecturer': cls.lecturer_name,
        'Room': cls.room_name,
        'Start Time': cls.start_time,
        'End Time': cls.end_time,
        'Cancellation Reason': cls.cancellation_reason,
        'Cancelled By': cls.cancelled_by_name,
        'Cancelled At': cls.created_at
      }));

      // Create worksheet
      const ws = XLSX.utils.json_to_sheet(excelData);
      
      // Set column widths
      const colWidths = [
        { wch: 12 }, // Date
        { wch: 10 }, // Day
        { wch: 12 }, // Unit Code
        { wch: 20 }, // Unit Name
        { wch: 12 }, // Course Code
        { wch: 20 }, // Course Name
        { wch: 10 }, // Semester
        { wch: 20 }, // Lecturer
        { wch: 15 }, // Room
        { wch: 12 }, // Start Time
        { wch: 12 }, // End Time
        { wch: 30 }, // Cancellation Reason
        { wch: 20 }, // Cancelled By
        { wch: 20 }, // Cancelled At
      ];
      ws['!cols'] = colWidths;

      // Add worksheet to workbook
      XLSX.utils.book_append_sheet(wb, ws, 'Cancelled Classes');

      // Generate buffer
      const excelBuffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
      
      const fileName = `cancelled-classes-${new Date().toISOString().split('T')[0]}.xlsx`;
      
      return new Response(excelBuffer, {
        headers: {
          'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          'Content-Disposition': `attachment; filename="${fileName}"`,
        },
      });
    }

    return Response.json(cancelledClasses);

  } catch (error) {
    console.error('Cancelled classes report error:', error);
    return Response.json({ error: 'Failed to generate report' }, { status: 500 });
  }
}
