import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import pool from '@/lib/db';

export async function GET(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user.role !== 'admin') {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type');
    const format = searchParams.get('format') || 'pdf';

    if (!type) {
      return Response.json({ error: 'Report type is required' }, { status: 400 });
    }

    let data;
    let filename;
    let htmlContent = '';

    switch (type) {
      case 'users':
        data = await generateUsersReport();
        filename = `users_report_${new Date().toISOString().split('T')[0]}`;
        break;
      case 'courses':
        data = await generateCoursesReport();
        filename = `courses_report_${new Date().toISOString().split('T')[0]}`;
        break;
      case 'units':
        data = await generateUnitsReport();
        filename = `units_report_${new Date().toISOString().split('T')[0]}`;
        break;
      case 'rooms':
        data = await generateRoomsReport();
        filename = `rooms_report_${new Date().toISOString().split('T')[0]}`;
        break;
      case 'timetable':
        data = await generateTimetableReport();
        filename = `timetable_report_${new Date().toISOString().split('T')[0]}`;
        break;
      default:
        return Response.json({ error: 'Invalid report type' }, { status: 400 });
    }

    if (format === 'print') {
      htmlContent = generatePrintHTML(data, type);
      return Response.json({ html: htmlContent });
    } else if (format === 'excel') {
      // For now, return CSV data (in a real app, you'd use a library like xlsx)
      const csvData = generateCSV(data, type);
      return Response.json({
        success: true,
        filename: `${filename}.csv`,
        downloadUrl: `data:text/csv;base64,${Buffer.from(csvData).toString('base64')}`,
        recordCount: data.length
      });
    } else {
      // For PDF, return HTML that can be converted to PDF
      htmlContent = generatePDFHTML(data, type);
      return Response.json({
        success: true,
        filename: `${filename}.pdf`,
        downloadUrl: `data:text/html;base64,${Buffer.from(htmlContent).toString('base64')}`,
        recordCount: data.length
      });
    }

  } catch (error) {
    console.error('Generate report error:', error);
    return Response.json({ error: 'Failed to generate report' }, { status: 500 });
  }
}

async function generateUsersReport() {
  const [users] = await pool.query(`
    SELECT u.*, 
           CASE 
             WHEN s.id IS NOT NULL THEN 'Student'
             WHEN l.id IS NOT NULL THEN 'Lecturer'
             ELSE 'Unknown'
           END as role,
           s.reg_number, s.course_id, s.semester,
           l.staff_id, l.department,
           c.name as course_name
    FROM users u
    LEFT JOIN students s ON u.id = s.user_id
    LEFT JOIN lecturers l ON u.id = l.user_id
    LEFT JOIN courses c ON s.course_id = c.id
    ORDER BY u.name
  `);
  return users;
}

async function generateCoursesReport() {
  const [courses] = await pool.query(`
    SELECT c.*, 
           COUNT(s.id) as student_count,
           COUNT(u.id) as unit_count
    FROM courses c
    LEFT JOIN students s ON c.id = s.course_id
    LEFT JOIN units u ON c.id = u.course_id
    GROUP BY c.id
    ORDER BY c.name
  `);
  return courses;
}

async function generateUnitsReport() {
  const [units] = await pool.query(`
    SELECT u.*, c.name as course_name, c.code as course_code
    FROM units u
    JOIN courses c ON u.course_id = c.id
    ORDER BY c.name, u.semester, u.name
  `);
  return units;
}

async function generateRoomsReport() {
  const [rooms] = await pool.query(`
    SELECT r.*, 
           COUNT(t.id) as timetable_usage
    FROM rooms r
    LEFT JOIN timetable t ON r.id = t.room_id
    GROUP BY r.id
    ORDER BY r.building, r.name
  `);
  return rooms;
}

async function generateTimetableReport() {
  const [timetable] = await pool.query(`
    SELECT t.*, 
           u.name as unit_name, u.code as unit_code,
           l.name as lecturer_name,
           r.name as room_name, r.building,
           c.name as course_name, c.code as course_code
    FROM timetable t
    JOIN units u ON t.unit_id = u.id
    JOIN lecturers lec ON t.lecturer_id = lec.id
    JOIN users l ON lec.user_id = l.id
    JOIN rooms r ON t.room_id = r.id
    JOIN courses c ON t.course_id = c.id
    ORDER BY t.day_of_week, t.start_time
  `);
  return timetable;
}

function generatePDFHTML(data, type) {
  const title = `${type.charAt(0).toUpperCase() + type.slice(1)} Report`;
  const date = new Date().toLocaleDateString();
  
  let tableHTML = '';
  let headers = [];
  
  switch (type) {
    case 'users':
      headers = ['ID', 'Name', 'Email', 'Role', 'Reg Number', 'Staff ID', 'Course', 'Department'];
      tableHTML = data.map(user => `
        <tr>
          <td>${user.id}</td>
          <td>${user.name}</td>
          <td>${user.email}</td>
          <td>${user.role}</td>
          <td>${user.reg_number || '-'}</td>
          <td>${user.staff_id || '-'}</td>
          <td>${user.course_name || '-'}</td>
          <td>${user.department || '-'}</td>
        </tr>
      `).join('');
      break;
    case 'courses':
      headers = ['ID', 'Name', 'Code', 'Department', 'Duration', 'Students', 'Units'];
      tableHTML = data.map(course => `
        <tr>
          <td>${course.id}</td>
          <td>${course.name}</td>
          <td>${course.code}</td>
          <td>${course.department || '-'}</td>
          <td>${course.duration_years} years</td>
          <td>${course.student_count}</td>
          <td>${course.unit_count}</td>
        </tr>
      `).join('');
      break;
    case 'units':
      headers = ['ID', 'Name', 'Code', 'Course', 'Semester', 'Credit Hours'];
      tableHTML = data.map(unit => `
        <tr>
          <td>${unit.id}</td>
          <td>${unit.name}</td>
          <td>${unit.code}</td>
          <td>${unit.course_name} (${unit.course_code})</td>
          <td>${unit.semester}</td>
          <td>${unit.credit_hours}</td>
        </tr>
      `).join('');
      break;
    case 'rooms':
      headers = ['ID', 'Name', 'Building', 'Capacity', 'Type', 'Status', 'Usage'];
      tableHTML = data.map(room => `
        <tr>
          <td>${room.id}</td>
          <td>${room.name}</td>
          <td>${room.building}</td>
          <td>${room.capacity}</td>
          <td>${room.room_type}</td>
          <td>${room.is_active ? 'Active' : 'Inactive'}</td>
          <td>${room.timetable_usage} classes</td>
        </tr>
      `).join('');
      break;
    case 'timetable':
      headers = ['ID', 'Unit', 'Lecturer', 'Room', 'Course', 'Day', 'Time', 'Academic Year', 'Semester'];
      tableHTML = data.map(entry => `
        <tr>
          <td>${entry.id}</td>
          <td>${entry.unit_name} (${entry.unit_code})</td>
          <td>${entry.lecturer_name}</td>
          <td>${entry.room_name} (${entry.building})</td>
          <td>${entry.course_name}</td>
          <td>${entry.day_of_week}</td>
          <td>${entry.start_time} - ${entry.end_time}</td>
          <td>${entry.academic_year}</td>
          <td>${entry.semester}</td>
        </tr>
      `).join('');
      break;
  }

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <title>${title}</title>
      <style>
        body { font-family: Arial, sans-serif; margin: 20px; }
        .header { text-align: center; margin-bottom: 30px; }
        .header h1 { color: #333; margin-bottom: 10px; }
        .header p { color: #666; }
        table { width: 100%; border-collapse: collapse; margin-top: 20px; }
        th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
        th { background-color: #f5f5f5; font-weight: bold; }
        tr:nth-child(even) { background-color: #f9f9f9; }
        .footer { margin-top: 30px; text-align: center; color: #666; font-size: 12px; }
      </style>
    </head>
    <body>
      <div class="header">
        <h1>${title}</h1>
        <p>Generated on ${date} | Total Records: ${data.length}</p>
      </div>
      
      <table>
        <thead>
          <tr>
            ${headers.map(h => `<th>${h}</th>`).join('')}
          </tr>
        </thead>
        <tbody>
          ${tableHTML}
        </tbody>
      </table>
      
      <div class="footer">
        <p>Generated by Education Schedule Management System</p>
      </div>
    </body>
    </html>
  `;
}

function generatePrintHTML(data, type) {
  // Similar to PDF HTML but optimized for printing
  return generatePDFHTML(data, type);
}

function generateCSV(data, type) {
  let headers = [];
  let rows = [];
  
  switch (type) {
    case 'users':
      headers = ['ID', 'Name', 'Email', 'Role', 'Reg Number', 'Staff ID', 'Course', 'Department'];
      rows = data.map(user => [
        user.id,
        user.name,
        user.email,
        user.role,
        user.reg_number || '',
        user.staff_id || '',
        user.course_name || '',
        user.department || ''
      ]);
      break;
    case 'courses':
      headers = ['ID', 'Name', 'Code', 'Department', 'Duration (Years)', 'Students', 'Units'];
      rows = data.map(course => [
        course.id,
        course.name,
        course.code,
        course.department || '',
        course.duration_years,
        course.student_count,
        course.unit_count
      ]);
      break;
    case 'units':
      headers = ['ID', 'Name', 'Code', 'Course', 'Course Code', 'Semester', 'Credit Hours'];
      rows = data.map(unit => [
        unit.id,
        unit.name,
        unit.code,
        unit.course_name,
        unit.course_code,
        unit.semester,
        unit.credit_hours
      ]);
      break;
    case 'rooms':
      headers = ['ID', 'Name', 'Building', 'Capacity', 'Type', 'Status', 'Usage'];
      rows = data.map(room => [
        room.id,
        room.name,
        room.building,
        room.capacity,
        room.room_type,
        room.is_active ? 'Active' : 'Inactive',
        room.timetable_usage || 0
      ]);
      break;
    case 'timetable':
      headers = ['ID', 'Unit', 'Unit Code', 'Lecturer', 'Room', 'Building', 'Course', 'Day', 'Start Time', 'End Time', 'Academic Year', 'Semester'];
      rows = data.map(entry => [
        entry.id,
        entry.unit_name,
        entry.unit_code,
        entry.lecturer_name,
        entry.room_name,
        entry.building,
        entry.course_name,
        entry.day_of_week,
        entry.start_time,
        entry.end_time,
        entry.academic_year,
        entry.semester
      ]);
      break;
  }
  
  // Convert to CSV
  const csvContent = [
    headers.join(','),
    ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
  ].join('\n');
  
  return csvContent;
}
