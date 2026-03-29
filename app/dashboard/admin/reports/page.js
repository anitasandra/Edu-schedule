'use client';
import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';

export default function ReportsManagement() {
  const { data: session } = useSession();
  const [reports, setReports] = useState({});
  const [loading, setLoading] = useState(true);
  const [selectedReport, setSelectedReport] = useState(null);
  const [reportData, setReportData] = useState(null);
  const [generating, setGenerating] = useState(false);
  const [viewingReport, setViewingReport] = useState(null);

  useEffect(() => {
    fetchReports();
  }, []);

  const fetchReports = async () => {
    try {
      // Fetch all report data from database
      const response = await fetch('/api/reports');
      const data = await response.json();
      
      if (response.ok) {
        setReports({
          users: data.users || [],
          courses: data.courses || [],
          units: data.units || [],
          rooms: data.rooms || [],
          timetable: data.timetable || []
        });
      } else {
        console.error('Failed to fetch reports:', data.error);
        setReports({
          users: [],
          courses: [],
          units: [],
          rooms: [],
          timetable: []
        });
      }
    } catch (error) {
      console.error('Failed to fetch reports:', error);
      setReports({
        users: [],
        courses: [],
        units: [],
        rooms: [],
        timetable: []
      });
    } finally {
      setLoading(false);
    }
  };

  const generateReportHTML = (reportType) => {
    const data = reports[reportType] || [];
    const title = `${reportType.charAt(0).toUpperCase() + reportType.slice(1)} Report`;
    const date = new Date().toLocaleDateString();
    
    let headers = [];
    let tableHTML = '';
    
    switch (reportType) {
      case 'users':
        headers = ['Name', 'Email', 'Role', 'Reg Number', 'Staff ID', 'Course', 'Department'];
        tableHTML = data.map(user => `
          <tr>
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
        headers = ['Name', 'Code', 'Department', 'Duration', 'Students', 'Units'];
        tableHTML = data.map(course => `
          <tr>
            <td>${course.name}</td>
            <td>${course.code}</td>
            <td>${course.department || '-'}</td>
            <td>${course.duration_years} years</td>
            <td>${course.student_count || 0}</td>
            <td>${course.unit_count || 0}</td>
          </tr>
        `).join('');
        break;
      case 'units':
        headers = ['Name', 'Code', 'Course', 'Semester', 'Credit Hours'];
        tableHTML = data.map(unit => `
          <tr>
            <td>${unit.name}</td>
            <td>${unit.code}</td>
            <td>${unit.course_name} (${unit.course_code})</td>
            <td>${unit.semester}</td>
            <td>${unit.credit_hours}</td>
          </tr>
        `).join('');
        break;
      case 'rooms':
        headers = ['Name', 'Building', 'Capacity', 'Type', 'Status', 'Usage'];
        tableHTML = data.map(room => `
          <tr>
            <td>${room.name}</td>
            <td>${room.building}</td>
            <td>${room.capacity}</td>
            <td>${room.room_type}</td>
            <td>${room.is_active ? 'Active' : 'Inactive'}</td>
            <td>${room.timetable_usage || 0} classes</td>
          </tr>
        `).join('');
        break;
      case 'timetable':
        headers = ['Unit', 'Lecturer', 'Room', 'Course', 'Day', 'Time', 'Academic Year', 'Semester'];
        tableHTML = data.map(entry => `
          <tr>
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
  };

  const downloadReport = (reportType) => {
    try {
      const htmlContent = generateReportHTML(reportType);
      const blob = new Blob([htmlContent], { type: 'text/html' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `${reportType}_report_${new Date().toISOString().split('T')[0]}.html`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(link.href);
      
      alert('Report downloaded successfully! Open the file in your browser and save as PDF.');
    } catch (error) {
      console.error('Download error:', error);
      alert('Failed to download report');
    }
  };

  const printReport = (reportType) => {
    const htmlContent = generateReportHTML(reportType);
    const printWindow = window.open('', '_blank');
    printWindow.document.write(htmlContent);
    printWindow.document.close();
    printWindow.focus();
    printWindow.print();
    printWindow.close();
  };

  const viewReport = (reportType) => {
    const data = reports[reportType] || [];
    setViewingReport({
      type: reportType,
      data: data,
      headers: getReportHeaders(reportType)
    });
  };

  const getReportHeaders = (reportType) => {
    switch (reportType) {
      case 'users':
        return ['Name', 'Email', 'Role', 'Reg Number', 'Staff ID', 'Course', 'Department'];
      case 'courses':
        return ['Name', 'Code', 'Department', 'Duration', 'Students', 'Units'];
      case 'units':
        return ['Name', 'Code', 'Course', 'Semester', 'Credit Hours'];
      case 'rooms':
        return ['Name', 'Building', 'Capacity', 'Type', 'Status', 'Usage'];
      case 'timetable':
        return ['Unit', 'Lecturer', 'Room', 'Course', 'Day', 'Time', 'Academic Year', 'Semester'];
      default:
        return ['ID', 'Name'];
    }
  };

  const getReportIcon = (reportType) => {
    switch (reportType) {
      case 'users':
        return '👥';
      case 'courses':
        return '📚';
      case 'units':
        return '📖';
      case 'rooms':
        return '🏢';
      case 'timetable':
        return '📅';
      default:
        return '📊';
    }
  };

  const getReportDescription = (reportType) => {
    switch (reportType) {
      case 'users':
        return 'Complete list of all users including students and lecturers with their details';
      case 'courses':
        return 'All courses offered with department, duration, and enrollment information';
      case 'units':
        return 'All academic units organized by courses and semesters with credit hours';
      case 'rooms':
        return 'All physical rooms with capacity, type, and availability status';
      case 'timetable':
        return 'Complete class schedule with lecturer, room, and time assignments';
      default:
        return 'Comprehensive report with detailed information';
    }
  };

  const getReportRowData = (reportType, row) => {
    switch (reportType) {
      case 'users':
        return [
          row.name,
          row.email,
          row.role,
          row.reg_number || '-',
          row.staff_id || '-',
          row.course_name || '-',
          row.department || '-'
        ];
      case 'courses':
        return [
          row.name,
          row.code,
          row.department || 'N/A',
          `${row.duration_years} years`,
          row.student_count || 0,
          row.unit_count || 0
        ];
      case 'units':
        return [
          row.name,
          row.code,
          `${row.course_name} (${row.course_code})`,
          row.semester,
          row.credit_hours
        ];
      case 'rooms':
        return [
          row.name,
          row.building,
          row.capacity,
          row.room_type,
          row.is_active ? 'Active' : 'Inactive',
          `${row.timetable_usage || 0} classes`
        ];
      case 'timetable':
        return [
          `${row.unit_name} (${row.unit_code})`,
          row.lecturer_name,
          `${row.room_name} (${row.building})`,
          row.course_name,
          row.day_of_week,
          `${row.start_time} - ${row.end_time}`,
          row.academic_year,
          row.semester
        ];
      default:
        return [row.id, row.name];
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-indigo-500"></div>
      </div>
    );
  }

  const reportTypes = [
    { type: 'users', name: 'Users Report', color: 'blue' },
    { type: 'courses', name: 'Courses Report', color: 'green' },
    { type: 'units', name: 'Units Report', color: 'purple' },
    { type: 'rooms', name: 'Rooms Report', color: 'yellow' },
    { type: 'timetable', name: 'Timetable Report', color: 'red' }
  ];

  return (
    <div className="print:bg-white">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Reports Management</h1>
        <p className="mt-2 text-gray-600">Generate and export comprehensive reports from database</p>
      </div>

      {/* Report Generation Statistics - Moved to Top */}
      <div className="bg-white shadow rounded-lg p-6 mb-8">
        <h2 className="text-xl font-bold text-gray-900 mb-4">Report Generation Statistics</h2>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          {reportTypes.map((report) => (
            <div key={report.type} className="bg-gray-50 rounded-lg p-4 text-center">
              <div className="text-2xl mb-2">{getReportIcon(report.type)}</div>
              <div className="text-2xl font-bold text-gray-900">
                {reports[report.type]?.length || 0}
              </div>
              <div className="text-sm text-gray-600 capitalize">{report.type}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Reports List */}
      <div className="bg-white shadow rounded-lg p-6">
        <h2 className="text-xl font-bold text-gray-900 mb-4">Available Reports</h2>
        <div className="space-y-4">
          {reportTypes.map((report) => {
            const recordCount = reports[report.type]?.length || 0;
            return (
              <div
                key={report.type}
                className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <div className="text-2xl">{getReportIcon(report.type)}</div>
                    <div>
                      <h3 className="text-lg font-medium text-gray-900">{report.name}</h3>
                      <p className="text-sm text-gray-600">{getReportDescription(report.type)}</p>
                      <div className="mt-1">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-indigo-100 text-indigo-800">
                          {recordCount} records
                        </span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => viewReport(report.type)}
                      disabled={recordCount === 0}
                      className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white px-3 py-2 rounded-md text-sm font-medium transition-colors"
                    >
                      👁️ View
                    </button>
                    <button
                      onClick={() => printReport(report.type)}
                      disabled={recordCount === 0}
                      className="bg-gray-600 hover:bg-gray-700 disabled:bg-gray-400 text-white px-3 py-2 rounded-md text-sm font-medium transition-colors"
                    >
                      🖨️ Print
                    </button>
                    <button
                      onClick={() => downloadReport(report.type)}
                      disabled={recordCount === 0}
                      className="bg-green-600 hover:bg-green-700 disabled:bg-gray-400 text-white px-3 py-2 rounded-md text-sm font-medium transition-colors"
                    >
                      📥 Download PDF
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Report View Modal */}
      {viewingReport && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-6xl w-full max-h-[90vh] overflow-hidden">
            <div className="flex justify-between items-center p-6 border-b">
              <h2 className="text-xl font-bold text-gray-900">
                {viewingReport.type.charAt(0).toUpperCase() + viewingReport.type.slice(1)} Report
              </h2>
              <button
                onClick={() => setViewingReport(null)}
                className="text-gray-400 hover:text-gray-600"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            
            <div className="p-6 overflow-auto" style={{ maxHeight: 'calc(90vh - 200px)' }}>
              <div className="mb-4">
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-indigo-100 text-indigo-800">
                  {viewingReport.data.length} records
                </span>
              </div>
              
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      {viewingReport.headers.map((header, index) => (
                        <th key={index} className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          {header}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {viewingReport.data.map((row, rowIndex) => (
                      <tr key={rowIndex}>
                        {getReportRowData(viewingReport.type, row).map((cell, cellIndex) => (
                          <td key={cellIndex} className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {cell || '-'}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
                {viewingReport.data.length === 0 && (
                  <div className="text-center py-8 text-gray-500">
                    No data available for this report
                  </div>
                )}
              </div>
            </div>
            
            <div className="flex justify-end space-x-3 p-6 border-t bg-gray-50">
              <button
                onClick={() => printReport(viewingReport.type)}
                className="bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded-md text-sm font-medium transition-colors"
              >
                🖨️ Print
              </button>
              <button
                onClick={() => downloadReport(viewingReport.type)}
                className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-md text-sm font-medium transition-colors"
              >
                📥 Download PDF
              </button>
              <button
                onClick={() => setViewingReport(null)}
                className="bg-gray-200 hover:bg-gray-300 text-gray-800 px-4 py-2 rounded-md text-sm font-medium transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
