'use client';
import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';

export default function LecturerDashboard() {
  const { data: session } = useSession();
  const [todaySchedule, setTodaySchedule] = useState([]);
  const [upcomingClasses, setUpcomingClasses] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchLecturerSchedule();
  }, []);

  const fetchLecturerSchedule = async () => {
    try {
      const response = await fetch('/api/lecturer/schedule');
      const data = await response.json();
      
      const today = new Date().toISOString().split('T')[0];
      const dayOfWeek = new Date().toLocaleDateString('en-US', { weekday: 'long' });
      
      // Filter today's classes
      const todayClasses = data.filter(item => 
        item.day_of_week === dayOfWeek && item.status !== 'cancelled'
      );
      
      // Filter upcoming classes (next 3 days)
      const upcoming = data.filter(item => {
        const classDate = new Date();
        const dayIndex = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].indexOf(item.day_of_week);
        classDate.setDate(classDate.getDate() + ((dayIndex - classDate.getDay() + 7) % 7));
        return classDate > new Date() && item.status !== 'cancelled';
      }).slice(0, 6);
      
      setTodaySchedule(todayClasses);
      setUpcomingClasses(upcoming);
    } catch (error) {
      console.error('Failed to fetch lecturer schedule:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCheckIn = async (timetableId) => {
    try {
      const response = await fetch('/api/sessions/checkin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ timetableId })
      });
      
      if (response.ok) {
        fetchLecturerSchedule(); // Refresh schedule
      } else {
        const error = await response.json();
        alert(error.error || 'Check-in failed');
      }
    } catch (error) {
      console.error('Check-in error:', error);
      alert('Check-in failed');
    }
  };

  const handleCancelClass = async (timetableId) => {
    const reason = prompt('Please provide a reason for cancellation:');
    if (!reason) return;

    try {
      const response = await fetch('/api/sessions/cancel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ timetableId, reason })
      });
      
      if (response.ok) {
        fetchLecturerSchedule(); // Refresh schedule
      } else {
        const error = await response.json();
        alert(error.error || 'Cancellation failed');
      }
    } catch (error) {
      console.error('Cancellation error:', error);
      alert('Cancellation failed');
    }
  };

  const canCheckIn = (startTime) => {
    const now = new Date();
    const classStart = new Date();
    const [hours, minutes] = startTime.split(':');
    classStart.setHours(parseInt(hours), parseInt(minutes), 0, 0);
    
    const earliest = new Date(classStart.getTime() - 30 * 60 * 1000); // 30 min before
    const latest = new Date(classStart.getTime() + 15 * 60 * 1000);   // 15 min after
    
    return now >= earliest && now <= latest;
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-indigo-500"></div>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Lecturer Dashboard</h1>
        <p className="mt-2 text-gray-600">Welcome back, {session?.user?.name}</p>
      </div>

      {/* Today's Schedule */}
      <div className="bg-white shadow rounded-lg mb-8">
        <div className="px-4 py-5 sm:p-6">
          <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">Today's Classes</h3>
          {todaySchedule.length === 0 ? (
            <p className="text-gray-500">No classes scheduled for today</p>
          ) : (
            <div className="space-y-4">
              {todaySchedule.map((item) => (
                <div key={item.id} className="border border-gray-200 rounded-lg p-4">
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <h4 className="text-lg font-medium text-gray-900">{item.unit_name}</h4>
                      <p className="text-sm text-gray-600">{item.course_name} - {item.semester}</p>
                      <div className="mt-2 text-sm text-gray-500">
                        <p>Time: {item.start_time} - {item.end_time}</p>
                        <p>Room: {item.room_name} ({item.building})</p>
                      </div>
                    </div>
                    <div className="flex space-x-2 ml-4">
                      {canCheckIn(item.start_time) && (
                        <button
                          onClick={() => handleCheckIn(item.id)}
                          className="inline-flex items-center px-3 py-2 border border-transparent text-sm leading-4 font-medium rounded-md text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500"
                        >
                          Check In
                        </button>
                      )}
                      <button
                        onClick={() => handleCancelClass(item.id)}
                        className="inline-flex items-center px-3 py-2 border border-transparent text-sm leading-4 font-medium rounded-md text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Upcoming Classes */}
      <div className="bg-white shadow rounded-lg">
        <div className="px-4 py-5 sm:p-6">
          <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">Upcoming Classes</h3>
          {upcomingClasses.length === 0 ? (
            <p className="text-gray-500">No upcoming classes</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {upcomingClasses.map((item) => (
                <div key={item.id} className="border border-gray-200 rounded-lg p-4">
                  <h4 className="font-medium text-gray-900">{item.unit_name}</h4>
                  <p className="text-sm text-gray-600">{item.day_of_week}</p>
                  <p className="text-sm text-gray-500">{item.start_time} - {item.end_time}</p>
                  <p className="text-sm text-gray-500">Room: {item.room_name}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
