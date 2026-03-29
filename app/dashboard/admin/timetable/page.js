'use client';
import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';

export default function TimetableManagement() {
  const { data: session } = useSession();
  const [timetable, setTimetable] = useState([]);
  const [courses, setCourses] = useState([]);
  const [units, setUnits] = useState([]);
  const [lecturers, setLecturers] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState('');
  const [semester, setSemester] = useState('');
  const [academicYear, setAcademicYear] = useState('2025');
  const [conflicts, setConflicts] = useState([]);
  const [showConflicts, setShowConflicts] = useState(false);
  const [selectedEntry, setSelectedEntry] = useState(null);
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      // Fetch each API separately to handle failures gracefully
      const timetableRes = await fetch('/api/timetable').then(r => r.json()).catch(() => []);
      const coursesRes = await fetch('/api/courses').then(r => r.json()).catch(() => []);
      const unitsRes = await fetch('/api/units').then(r => r.json()).catch(() => []);
      const lecturersRes = await fetch('/api/lecturers').then(r => r.json()).catch(() => []);
      const roomsRes = await fetch('/api/rooms').then(r => r.json()).catch(() => []);

      setTimetable(Array.isArray(timetableRes) ? timetableRes : []);
      setCourses(Array.isArray(coursesRes) ? coursesRes : []);
      setUnits(Array.isArray(unitsRes) ? unitsRes : []);
      setLecturers(Array.isArray(lecturersRes) ? lecturersRes : []);
      setRooms(Array.isArray(roomsRes) ? roomsRes : []);
    } catch (error) {
      console.error('Failed to fetch data:', error);
    } finally {
      setLoading(false);
    }
  };

  const generateTimetable = async () => {
    if (!selectedCourse || !semester) {
      alert('Please select course and semester');
      return;
    }

    setGenerating(true);
    setConflicts([]);
    setShowConflicts(false);

    try {
      const response = await fetch('/api/timetable/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          courseId: selectedCourse,
          semester,
          academicYear
        })
      });

      const result = await response.json();

      if (response.ok) {
        setTimetable(result.timetable || []);
        if (result.conflicts && result.conflicts.length > 0) {
          setConflicts(result.conflicts);
          setShowConflicts(true);
        }
        alert(`Timetable generated successfully! ${result.conflicts?.length || 0} conflicts found.`);
      } else {
        alert(`Failed to generate timetable: ${result.error || 'Unknown error'}`);
      }
    } catch (error) {
      console.error('Generate error:', error);
      alert('Failed to generate timetable: Network error');
    } finally {
      setGenerating(false);
    }
  };

  const clearTimetable = async () => {
    if (!confirm('Are you sure you want to clear the entire timetable? This action cannot be undone.')) {
      return;
    }

    try {
      const response = await fetch('/api/timetable/clear', {
        method: 'DELETE'
      });

      if (response.ok) {
        setTimetable([]);
        alert('Timetable cleared successfully');
      } else {
        alert('Failed to clear timetable');
      }
    } catch (error) {
      console.error('Clear error:', error);
      alert('Failed to clear timetable');
    }
  };

  const deleteEntry = async (entryId) => {
    if (!confirm('Are you sure you want to delete this timetable entry?')) return;

    try {
      const response = await fetch(`/api/timetable/${entryId}`, {
        method: 'DELETE'
      });

      if (response.ok) {
        setTimetable(timetable.filter(entry => entry.id !== entryId));
        alert('Entry deleted successfully');
      } else {
        alert('Failed to delete entry');
      }
    } catch (error) {
      console.error('Delete error:', error);
      alert('Failed to delete entry');
    }
  };

  const downloadTimetable = async () => {
    try {
      // Generate HTML content directly
      const htmlContent = generateTimetableHTML();
      
      // Create blob and download
      const blob = new Blob([htmlContent], { type: 'text/html' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `timetable_${new Date().toISOString().split('T')[0]}.html`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(link.href);
      
      alert('Timetable downloaded successfully! Open the file in your browser and save as PDF.');
    } catch (error) {
      console.error('Download error:', error);
      alert('Failed to download timetable');
    }
  };

  const generateTimetableHTML = () => {
    const title = 'Timetable Report';
    const date = new Date().toLocaleDateString();
    
    let tableHTML = '';
    const headers = ['Unit', 'Lecturer', 'Room', 'Course', 'Day', 'Time', 'Academic Year', 'Semester'];
    
    tableHTML = timetable.map(entry => `
      <tr>
        <td>${getUnitName(entry.unit_id)}</td>
        <td>${getLecturerName(entry.lecturer_id)}</td>
        <td>${getRoomName(entry.room_id)}</td>
        <td>${getCourseName(entry.course_id)}</td>
        <td>${entry.day_of_week}</td>
        <td>${entry.start_time} - ${entry.end_time}</td>
        <td>${entry.academic_year}</td>
        <td>${entry.semester}</td>
      </tr>
    `).join('');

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
          <p>Generated on ${date} | Total Records: ${timetable.length}</p>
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

  const printTimetable = () => {
    window.print();
  };

  const getUnitsForCourse = () => {
    return units.filter(unit => unit.course_id == selectedCourse && unit.semester === semester);
  };

  const getRoomName = (roomId) => {
    const room = rooms.find(r => r.id === roomId);
    return room ? `${room.name} (${room.building})` : 'Unknown Room';
  };

  const getRoomCapacity = (roomId) => {
    const room = rooms.find(r => r.id === roomId);
    return room ? room.capacity : 0;
  };

  const getLecturerName = (lecturerId) => {
    const lecturer = lecturers.find(l => l.id === lecturerId);
    return lecturer ? lecturer.name : 'Unknown Lecturer';
  };

  const getUnitName = (unitId) => {
    const unit = units.find(u => u.id === unitId);
    return unit ? unit.name : 'Unknown Unit';
  };

  const getCourseName = (courseId) => {
    const course = courses.find(c => c.id === courseId);
    return course ? course.name : 'Unknown Course';
  };

  const getRoomStatus = (roomId, day, time) => {
    const isOccupied = timetable.some(entry => 
      entry.room_id === roomId &&
      entry.day_of_week === day &&
      entry.start_time === time
    );
    return isOccupied ? 'occupied' : 'available';
  };

  const checkDoubleScheduling = (newEntry) => {
    const conflicts = timetable.filter(entry => {
      // Check for same lecturer at same time
      if (entry.lecturer_id === newEntry.lecturer_id && 
          entry.day_of_week === newEntry.day_of_week && 
          entry.start_time === newEntry.start_time) {
        return true;
      }
      // Check for same room at same time
      if (entry.room_id === newEntry.room_id && 
          entry.day_of_week === newEntry.day_of_week && 
          entry.start_time === newEntry.start_time) {
        return true;
      }
      return false;
    });
    return conflicts;
  };

  const groupTimetableByDay = (data) => {
    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    return days.map(day => ({
      day,
      entries: data.filter(item => item.day_of_week === day).sort((a, b) => {
        const timeA = parseInt(a.start_time.split(':')[0]);
        const timeB = parseInt(b.start_time.split(':')[0]);
        return timeA - timeB;
      })
    }));
  };

  const getTimeSlotClass = (startTime) => {
    const hour = parseInt(startTime.split(':')[0]);
    if (hour >= 8 && hour < 11) return 'bg-blue-100 border-blue-300';
    if (hour >= 11 && hour < 14) return 'bg-green-100 border-green-300';
    if (hour >= 14 && hour < 17) return 'bg-yellow-100 border-yellow-300';
    return 'bg-purple-100 border-purple-300';
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-indigo-500"></div>
      </div>
    );
  }

  return (
    <div className="print:bg-white">
      <div className="mb-8">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Timetable Management</h1>
            <p className="mt-2 text-gray-600">Generate and manage class schedules with intelligent conflict resolution</p>
          </div>
          <div className="flex space-x-3 print:hidden">
            <button
              onClick={printTimetable}
              className="bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
            >
              🖨️ Print
            </button>
            <button
              onClick={downloadTimetable}
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
            >
              📥 Download PDF
            </button>
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="bg-white shadow rounded-lg p-6 mb-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Course</label>
            <select
              value={selectedCourse}
              onChange={(e) => setSelectedCourse(e.target.value)}
              className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
            >
              <option value="">Select Course</option>
              {courses.map(course => (
                <option key={course.id} value={course.id}>
                  {course.name} ({course.code})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Semester</label>
            <select
              value={semester}
              onChange={(e) => setSemester(e.target.value)}
              className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
            >
              <option value="">Select Semester</option>
              <option value="1.1">Year 1 - Semester 1</option>
              <option value="1.2">Year 1 - Semester 2</option>
              <option value="2.1">Year 2 - Semester 1</option>
              <option value="2.2">Year 2 - Semester 2</option>
              <option value="3.1">Year 3 - Semester 1</option>
              <option value="3.2">Year 3 - Semester 2</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Academic Year</label>
            <input
              type="text"
              value={academicYear}
              onChange={(e) => setAcademicYear(e.target.value)}
              className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
            />
          </div>

          <div className="flex items-end space-x-2">
            <button
              onClick={generateTimetable}
              disabled={generating || !selectedCourse || !semester}
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-md text-sm font-medium disabled:opacity-50"
            >
              {generating ? 'Generating...' : 'Generate Timetable'}
            </button>
            <button
              onClick={clearTimetable}
              className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-md text-sm font-medium"
            >
              Clear All
            </button>
          </div>
        </div>

        {/* Statistics */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-sm">
          <div className="bg-gray-50 p-3 rounded">
            <div className="font-medium text-gray-700">Total Entries</div>
            <div className="text-2xl font-bold text-gray-900">{timetable.length}</div>
          </div>
          <div className="bg-gray-50 p-3 rounded">
            <div className="font-medium text-gray-700">Units to Schedule</div>
            <div className="text-2xl font-bold text-gray-900">{getUnitsForCourse().length}</div>
          </div>
          <div className="bg-gray-50 p-3 rounded">
            <div className="font-medium text-gray-700">Available Rooms</div>
            <div className="text-2xl font-bold text-gray-900">{rooms.filter(r => r.is_active === 1).length}</div>
          </div>
          <div className="bg-gray-50 p-3 rounded">
            <div className="font-medium text-gray-700">Available Lecturers</div>
            <div className="text-2xl font-bold text-gray-900">{lecturers.length}</div>
          </div>
        </div>
      </div>

      {/* Conflicts Alert */}
      {showConflicts && conflicts.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-md p-4 mb-6">
          <div className="flex">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 18a8 8 0 1116 0 8 8 0 01-16 0zm8-7a1 1 0 00-1-1V9a1 1 0 00-2 0v2a1 1 0 001 1zm0 4a1 1 0 100-2 0 1 1 0 002 0z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-red-800">
                {conflicts.length} Scheduling Conflicts Found
              </h3>
              <div className="mt-2 text-sm text-red-700">
                <ul className="list-disc list-inside space-y-1">
                  {conflicts.slice(0, 5).map((conflict, index) => (
                    <li key={index}>{conflict}</li>
                  ))}
                  {conflicts.length > 5 && <li>...and {conflicts.length - 5} more</li>}
                </ul>
              </div>
              <div className="mt-4">
                <button
                  onClick={() => setShowConflicts(false)}
                  className="text-sm font-medium text-red-600 hover:text-red-500"
                >
                  Dismiss
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Timetable Display */}
      {timetable.length === 0 ? (
        <div className="bg-white shadow rounded-lg p-8 text-center">
          <div className="text-gray-500 mb-4">No timetable entries found</div>
          <p className="text-sm text-gray-400 mb-4">
            Select a course and semester, then click "Generate Timetable" to create a schedule
          </p>
          <div className="text-xs text-gray-400">
            <div className="font-medium mb-2">Generation Rules:</div>
            <ul className="text-left space-y-1">
              <li>• Classes are 3 hours each</li>
              <li>• No classes during lunch (1-2 PM)</li>
              <li>• No lecturer/room conflicts</li>
              <li>• Optimal room allocation</li>
            </ul>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {groupTimetableByDay(timetable).map(({ day, entries }) => (
            <div key={day} className="bg-white shadow rounded-lg">
              <div className="px-6 py-4 border-b border-gray-200">
                <h3 className="text-lg font-medium text-gray-900">{day}</h3>
                <p className="text-sm text-gray-500 mt-1">{entries.length} classes scheduled</p>
              </div>
              <div className="p-6">
                {entries.length === 0 ? (
                  <p className="text-gray-500 text-center py-4">No classes scheduled</p>
                ) : (
                  <div className="space-y-3">
                    {entries.map((entry) => (
                      <div key={entry.id} className={`border rounded-lg p-4 ${getTimeSlotClass(entry.start_time)}`}>
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center space-x-3 mb-2">
                              <span className="text-sm font-medium text-gray-900">
                                {entry.start_time} - {entry.end_time}
                              </span>
                              <span className="px-2 py-1 text-xs font-semibold rounded-full bg-indigo-100 text-indigo-800">
                                {getUnitName(entry.unit_id)}
                              </span>
                              <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                                getRoomStatus(entry.room_id, entry.day_of_week, entry.start_time) === 'occupied'
                                  ? 'bg-red-100 text-red-800'
                                  : 'bg-green-100 text-green-800'
                              }`}>
                                {getRoomStatus(entry.room_id, entry.day_of_week, entry.start_time) === 'occupied' ? '🔴 Occupied' : '🟢 Available'}
                              </span>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2 text-sm text-gray-600">
                              <div className="flex items-center">
                                <svg className="w-4 h-4 mr-1 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                </svg>
                                <span className="font-medium">Lecturer:</span> {getLecturerName(entry.lecturer_id)}
                              </div>
                              <div className="flex items-center">
                                <svg className="w-4 h-4 mr-1 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                                </svg>
                                <span className="font-medium">Room:</span> {getRoomName(entry.room_id)}
                              </div>
                              <div className="flex items-center">
                                <svg className="w-4 h-4 mr-1 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                                </svg>
                                <span className="font-medium">Capacity:</span> {getRoomCapacity(entry.room_id)}
                              </div>
                              <div className="flex items-center">
                                <svg className="w-4 h-4 mr-1 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                                </svg>
                                <span className="font-medium">Course:</span> {getCourseName(entry.course_id)} - {entry.semester}
                              </div>
                            </div>
                            <div className="flex items-center mt-2 text-sm text-gray-600">
                              <svg className="w-4 h-4 mr-1 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                              </svg>
                              <span className="font-medium">Status:</span> {entry.status || 'scheduled'}
                            </div>
                          </div>
                          <div className="flex items-center space-x-2 ml-4">
                            <button
                              onClick={() => {
                                setSelectedEntry(entry);
                                setShowModal(true);
                              }}
                              className="text-indigo-600 hover:text-indigo-900 text-sm font-medium"
                            >
                              View Details
                            </button>
                            <button
                              onClick={() => deleteEntry(entry.id)}
                              className="text-red-600 hover:text-red-900 text-sm font-medium"
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Class Details Modal */}
      {showModal && selectedEntry && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50 print:hidden">
          <div className="bg-white rounded-lg max-w-md w-full p-6 shadow-xl">
            <div className="flex justify-between items-start mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Class Details</h3>
              <button
                onClick={() => setShowModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium text-gray-500">Unit</label>
                <p className="text-gray-900 font-semibold">{getUnitName(selectedEntry.unit_id)}</p>
              </div>

              <div>
                <label className="text-sm font-medium text-gray-500">Lecturer Assigned</label>
                <p className="text-gray-900 font-semibold">{getLecturerName(selectedEntry.lecturer_id)}</p>
              </div>

              <div>
                <label className="text-sm font-medium text-gray-500">Course & Semester</label>
                <p className="text-gray-900 font-semibold">{getCourseName(selectedEntry.course_id)} - {selectedEntry.semester}</p>
              </div>

              <div>
                <label className="text-sm font-medium text-gray-500">Classroom</label>
                <p className="text-gray-900 font-semibold">{getRoomName(selectedEntry.room_id)}</p>
                <p className="text-sm text-gray-600">Capacity: {getRoomCapacity(selectedEntry.room_id)} students</p>
              </div>

              <div>
                <label className="text-sm font-medium text-gray-500">Scheduled Time</label>
                <p className="text-gray-900 font-semibold">
                  {selectedEntry.day_of_week} | {selectedEntry.start_time} - {selectedEntry.end_time}
                </p>
              </div>

              <div>
                <label className="text-sm font-medium text-gray-500">Room Status</label>
                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                  getRoomStatus(selectedEntry.room_id, selectedEntry.day_of_week, selectedEntry.start_time) === 'occupied'
                    ? 'bg-red-100 text-red-800'
                    : 'bg-green-100 text-green-800'
                }`}>
                  {getRoomStatus(selectedEntry.room_id, selectedEntry.day_of_week, selectedEntry.start_time) === 'occupied' ? '🔴 Occupied' : '🟢 Available'}
                </span>
              </div>

              <div>
                <label className="text-sm font-medium text-gray-500">Academic Year</label>
                <p className="text-gray-900 font-semibold">{selectedEntry.academic_year}</p>
              </div>

              <div>
                <label className="text-sm font-medium text-gray-500">Status</label>
                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                  selectedEntry.status === 'scheduled' 
                    ? 'bg-green-100 text-green-800'
                    : selectedEntry.status === 'cancelled'
                    ? 'bg-red-100 text-red-800'
                    : 'bg-yellow-100 text-yellow-800'
                }`}>
                  {selectedEntry.status || 'scheduled'}
                </span>
              </div>
            </div>

            <div className="mt-6 flex space-x-3">
              <button
                onClick={() => {
                  deleteEntry(selectedEntry.id);
                  setShowModal(false);
                }}
                className="flex-1 bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
              >
                Delete Entry
              </button>
              <button
                onClick={() => setShowModal(false)}
                className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-800 px-4 py-2 rounded-lg text-sm font-medium transition-colors"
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
