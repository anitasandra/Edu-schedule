import { getServerSession } from 'next-auth';
import pool from '@/lib/db';
import jsPDF from 'jspdf';
import { writeFile } from 'fs/promises';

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
             c.name as course_name, c.code as course_code
      FROM class_sessions cs
      JOIN timetable t ON cs.timetable_id = t.id
      JOIN units u ON t.unit_id = u.id
      JOIN lecturers lec ON t.lecturer_id = lec.id
      JOIN users luser ON lec.user_id = luser.id
      JOIN rooms r ON t.room_id = r.id
      JOIN courses c ON t.course_id = c.id
      WHERE cs.status = 'scheduled' 
        AND cs.session_date < CURDATE()
        AND cs.checkin_time IS NULL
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

    const [missedClasses] = await pool.query(query, params);

    if (format === 'pdf') {
      // Generate PDF
      const doc = new jsPDF();
      
      // Title
      doc.setFontSize(20);
      doc.text('Missed Classes Report', 20, 20);
      
      // Date range
      doc.setFontSize(12);
      const dateRange = startDate && endDate 
        ? `Period: ${startDate} to ${endDate}`
        : 'All time';
      doc.text(dateRange, 20, 30);
      
      // Summary
      doc.setFontSize(14);
      doc.text(`Total Missed Classes: ${missedClasses.length}`, 20, 45);
      
      // Table headers
      doc.setFontSize(10);
      let yPosition = 60;
      doc.text('Date', 20, yPosition);
      doc.text('Unit', 40, yPosition);
      doc.text('Course', 80, yPosition);
      doc.text('Lecturer', 120, yPosition);
      doc.text('Room', 160, yPosition);
      doc.text('Time', 190, yPosition);
      
      yPosition += 10;
      
      // Table data
      missedClasses.forEach((cls) => {
        if (yPosition > 270) {
          doc.addPage();
          yPosition = 20;
        }
        
        doc.text(cls.session_date, 20, yPosition);
        doc.text(cls.unit_code || cls.unit_name.substring(0, 10), 40, yPosition);
        doc.text(c.course_code || c.course_name.substring(0, 15), 80, yPosition);
        doc.text(cls.lecturer_name.substring(0, 15), 120, yPosition);
        doc.text(cls.room_name, 160, yPosition);
        doc.text(`${cls.start_time} - ${cls.end_time}`, 190, yPosition);
        
        yPosition += 8;
      });
      
      // Save PDF
      const pdfBuffer = Buffer.from(doc.output('arraybuffer'));
      const fileName = `missed-classes-${new Date().toISOString().split('T')[0]}.pdf`;
      
      return new Response(pdfBuffer, {
        headers: {
          'Content-Type': 'application/pdf',
          'Content-Disposition': `attachment; filename="${fileName}"`,
        },
      });
    }

    return Response.json(missedClasses);

  } catch (error) {
    console.error('Missed classes report error:', error);
    return Response.json({ error: 'Failed to generate report' }, { status: 500 });
  }
}
