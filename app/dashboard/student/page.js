'use client';
import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';

export default function StudentDashboard() {
  const { data: session } = useSession();
  const [timetable, setTimetable] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStudentData();
  }, []);

  const fetchStudentData = async () => {
    try {
      // Fetch timetable
      const timetableResponse = await fetch('/api/student/timetable');
      if (timetableResponse.ok) {
        const timetableData = await timetableResponse.json();
        // Ensure timetable is always an array
        setTimetable(Array.isArray(timetableData) ? timetableData : []);
      } else {
        // Handle API errors by setting empty array
        setTimetable([]);
        console.error('Timetable API error:', timetableResponse.status);
      }

      // Fetch notifications
      const notificationsResponse = await fetch('/api/notifications');
      if (notificationsResponse.ok) {
        const notificationsData = await notificationsResponse.json();
        setNotifications(Array.isArray(notificationsData) ? notificationsData.slice(0, 5) : []);
      } else {
        setNotifications([]);
        console.error('Notifications API error:', notificationsResponse.status);
      }
    } catch (error) {
      console.error('Failed to fetch student data:', error);
      // Ensure arrays are set even on error
      setTimetable([]);
      setNotifications([]);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'scheduled':
        return 'bg-green-100 text-green-800';
      case 'active':
        return 'bg-blue-100 text-blue-800';
      case 'cancelled':
        return 'bg-red-100 text-red-800';
      case 'rescheduled':
      case 'makeup':
        return 'bg-yellow-100 text-yellow-800';
      case 'completed':
        return 'bg-gray-100 text-gray-600';
      default:
        return 'bg-gray-100 text-gray-600';
    }
  };

  const groupTimetableByDay = (timetable) => {
    // Ensure timetable is an array
    const safeTimetable = Array.isArray(timetable) ? timetable : [];
    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    return days.map(day => ({
      day,
      classes: safeTimetable.filter(item => item.day_of_week === day)
    }));
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-indigo-500"></div>
      </div>
    );
  }

  const weeklyTimetable = groupTimetableByDay(timetable);

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Student Dashboard</h1>
        <p className="mt-2 text-gray-600">
          Welcome back, {session?.user?.name} - {session?.user?.courseId && `Course ID: ${session.user.courseId}, Semester: ${session.user.semester}`}
        </p>
      </div>

      {/* Weekly Timetable */}
      <div className="bg-white shadow rounded-lg mb-8">
        <div className="px-4 py-5 sm:p-6">
          <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">Weekly Timetable</h3>
          {timetable.length === 0 ? (
            <p className="text-gray-500">No classes scheduled</p>
          ) : (
            <div className="space-y-6">
              {weeklyTimetable.map(({ day, classes }) => (
                <div key={day}>
                  <h4 className="font-medium text-gray-900 mb-2">{day}</h4>
                  {classes.length === 0 ? (
                    <p className="text-sm text-gray-500 ml-4">No classes</p>
                  ) : (
                    <div className="space-y-2 ml-4">
                      {classes.map((item) => (
                        <div key={item.id} className="flex items-center justify-between border-l-4 border-indigo-500 pl-4 py-2">
                          <div>
                            <div className="flex items-center space-x-2">
                              <span className="font-medium text-gray-900">{item.unit_name}</span>
                              <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(item.status)}`}>
                                {item.status}
                              </span>
                            </div>
                            <div className="text-sm text-gray-600">
                              {item.start_time} - {item.end_time} • {item.room_name} ({item.building})
                            </div>
                            <div className="text-sm text-gray-500">
                              Lecturer: {item.lecturer_name}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Notifications */}
      <div className="bg-white shadow rounded-lg">
        <div className="px-4 py-5 sm:p-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg leading-6 font-medium text-gray-900">Recent Notifications</h3>
            <a
              href="/dashboard/student/notifications"
              className="text-sm text-indigo-600 hover:text-indigo-900"
            >
              View all
            </a>
          </div>
          {notifications.length === 0 ? (
            <p className="text-gray-500">No notifications</p>
          ) : (
            <div className="space-y-3">
              {notifications.map((notification) => (
                <div key={notification.id} className="border-l-4 border-yellow-400 pl-4 py-2">
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="text-sm font-medium text-gray-900">{notification.title}</h4>
                      <p className="text-sm text-gray-600">{notification.message}</p>
                      <p className="text-xs text-gray-500 mt-1">
                        {new Date(notification.created_at).toLocaleDateString()} at {new Date(notification.created_at).toLocaleTimeString()}
                      </p>
                    </div>
                    {!notification.is_read && (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                        New
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
