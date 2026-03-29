'use client';
import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';

export default function UnitsManagement() {
  const { data: session } = useSession();
  const [courses, setCourses] = useState([]);
  const [units, setUnits] = useState([]);
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingUnit, setEditingUnit] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    courseId: '',
    semester: '',
    creditHours: ''
  });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    fetchCourses();
    fetchUnits();
  }, []);

  const fetchCourses = async () => {
    try {
      const response = await fetch('/api/courses');
      const data = await response.json();
      setCourses(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Failed to fetch courses:', error);
      setCourses([]);
    }
  };

  const fetchUnits = async () => {
    try {
      const response = await fetch('/api/units');
      const data = await response.json();
      setUnits(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Failed to fetch units:', error);
      setUnits([]);
    } finally {
      setLoading(false);
    }
  };

  const handleCourseClick = (course) => {
    setSelectedCourse(course);
  };

  const handleBackToCourses = () => {
    setSelectedCourse(null);
  };

  const resetForm = () => {
    setFormData({
      name: '',
      code: '',
      courseId: selectedCourse ? selectedCourse.id : '',
      semester: '',
      creditHours: ''
    });
    setErrors({});
    setEditingUnit(null);
    setShowForm(false);
  };

  const handleEdit = (unit) => {
    setEditingUnit(unit);
    setFormData({
      name: unit.name,
      code: unit.code,
      courseId: unit.course_id || '',
      semester: unit.semester || '',
      creditHours: unit.credit_hours || ''
    });
    setShowForm(true);
  };

  const handleDelete = async (unitId) => {
    if (!confirm('Are you sure you want to delete this unit? This will also delete related timetable entries.')) return;

    try {
      const response = await fetch(`/api/units/${unitId}`, {
        method: 'DELETE'
      });

      const result = await response.json();

      if (response.ok) {
        fetchUnits();
        alert('Unit deleted successfully');
      } else {
        alert(`Failed to delete unit: ${result.error || 'Unknown error'}`);
      }
    } catch (error) {
      console.error('Delete error:', error);
      alert('Failed to delete unit: Network error');
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.name.trim()) newErrors.name = 'Unit name is required';
    if (!formData.code.trim()) newErrors.code = 'Unit code is required';
    if (!formData.courseId) newErrors.courseId = 'Course selection is required';
    if (!formData.semester) newErrors.semester = 'Semester selection is required';
    if (!formData.creditHours.trim()) newErrors.creditHours = 'Credit hours are required';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setLoading(true);
    try {
      const url = editingUnit ? `/api/units/${editingUnit.id}` : '/api/units';
      const method = editingUnit ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });

      const result = await response.json();

      if (response.ok) {
        fetchUnits();
        resetForm();
        alert(editingUnit ? 'Unit updated successfully' : 'Unit created successfully');
      } else {
        alert(result.error || 'Operation failed');
      }
    } catch (error) {
      console.error('Submit error:', error);
      alert('Operation failed');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const getUnitsForCourse = (courseId) => {
    return units.filter(unit => unit.course_id == courseId);
  };

  const getUnitsBySemester = (units) => {
    const semesters = ['1.1', '1.2', '2.1', '2.2', '3.1', '3.2'];
    return semesters.map(semester => ({
      semester,
      units: units.filter(unit => unit.semester === semester)
    }));
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-indigo-500"></div>
      </div>
    );
  }

  // Show course selection view
  if (!selectedCourse) {
    return (
      <div>
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Units Management</h1>
          <p className="mt-2 text-gray-600">Click on a course to view and manage its units</p>
        </div>

        {/* Courses Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {courses.map((course) => {
            const courseUnits = getUnitsForCourse(course.id);
            return (
              <div
                key={course.id}
                onClick={() => handleCourseClick(course)}
                className="bg-white overflow-hidden shadow rounded-lg hover:shadow-lg transition-shadow cursor-pointer transform hover:scale-105 transition-transform"
              >
                <div className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex-shrink-0">
                      <div className="w-12 h-12 bg-indigo-600 rounded-full flex items-center justify-center">
                        <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                        </svg>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="px-2 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800">
                        {course.code}
                      </span>
                    </div>
                  </div>
                  <div>
                    <h3 className="text-lg font-medium text-gray-900 mb-2">{course.name}</h3>
                    <div className="flex items-center text-sm text-gray-500">
                      <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      {course.duration_years || 4} years
                    </div>
                    <div className="flex items-center text-sm text-gray-500 mt-1">
                      <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                      </svg>
                      {courseUnits.length} units
                    </div>
                    {course.department && (
                      <div className="flex items-center text-sm text-gray-500 mt-1">
                        <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                        </svg>
                        {course.department}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {courses.length === 0 && (
          <div className="text-center py-12">
            <div className="text-gray-500">No courses found</div>
            <p className="text-sm text-gray-400 mt-2">Please create courses first to manage their units</p>
          </div>
        )}
      </div>
    );
  }

  // Show units for selected course
  const courseUnits = getUnitsForCourse(selectedCourse.id);
  const unitsBySemester = getUnitsBySemester(courseUnits);

  return (
    <div>
      {/* Header with back button */}
      <div className="mb-8">
        <div className="flex items-center mb-4">
          <button
            onClick={handleBackToCourses}
            className="mr-4 text-indigo-600 hover:text-indigo-900 flex items-center"
          >
            <svg className="w-5 h-5 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Back to Courses
          </button>
        </div>
        <h1 className="text-3xl font-bold text-gray-900">
          Units for {selectedCourse.name}
        </h1>
        <p className="mt-2 text-gray-600">
          Manage units for {selectedCourse.code} ({courseUnits.length} units total)
        </p>
      </div>

      {/* Add Unit Button */}
      <div className="mb-6">
        <button
          onClick={() => setShowForm(true)}
          className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-md text-sm font-medium"
        >
          Add New Unit
        </button>
      </div>

      {/* Unit Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
            <div className="mt-3">
              <h3 className="text-lg font-medium text-gray-900 mb-4">
                {editingUnit ? 'Edit Unit' : 'Create New Unit'}
              </h3>
              
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Unit Name</label>
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    className={`mt-1 block w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 ${
                      errors.name ? 'border-red-500' : 'border-gray-300'
                    }`}
                  />
                  {errors.name && <p className="text-red-500 text-sm mt-1">{errors.name}</p>}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">Unit Code</label>
                  <input
                    type="text"
                    name="code"
                    value={formData.code}
                    onChange={handleChange}
                    className={`mt-1 block w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 ${
                      errors.code ? 'border-red-500' : 'border-gray-300'
                    }`}
                  />
                  {errors.code && <p className="text-red-500 text-sm mt-1">{errors.code}</p>}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">Course</label>
                  <input
                    type="text"
                    value={selectedCourse.name}
                    disabled
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm bg-gray-50"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">Semester</label>
                  <select
                    name="semester"
                    value={formData.semester}
                    onChange={handleChange}
                    className={`mt-1 block w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 ${
                      errors.semester ? 'border-red-500' : 'border-gray-300'
                    }`}
                  >
                    <option value="">Select Semester</option>
                    <option value="1.1">Year 1 - Semester 1</option>
                    <option value="1.2">Year 1 - Semester 2</option>
                    <option value="2.1">Year 2 - Semester 1</option>
                    <option value="2.2">Year 2 - Semester 2</option>
                    <option value="3.1">Year 3 - Semester 1</option>
                    <option value="3.2">Year 3 - Semester 2</option>
                  </select>
                  {errors.semester && <p className="text-red-500 text-sm mt-1">{errors.semester}</p>}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">Credit Hours</label>
                  <input
                    type="number"
                    name="creditHours"
                    value={formData.creditHours}
                    onChange={handleChange}
                    placeholder="e.g., 3, 4, 6"
                    min="1"
                    max="10"
                    className={`mt-1 block w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 ${
                      errors.creditHours ? 'border-red-500' : 'border-gray-300'
                    }`}
                  />
                  {errors.creditHours && <p className="text-red-500 text-sm mt-1">{errors.creditHours}</p>}
                </div>

                {/* Form Actions */}
                <div className="flex justify-end space-x-3 pt-4">
                  <button
                    type="button"
                    onClick={resetForm}
                    className="bg-gray-300 hover:bg-gray-400 text-gray-800 px-4 py-2 rounded-md text-sm font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-md text-sm font-medium disabled:opacity-50"
                  >
                    {loading ? 'Saving...' : (editingUnit ? 'Update' : 'Create')}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Units Display by Semester */}
      {courseUnits.length === 0 ? (
        <div className="bg-white shadow rounded-lg p-8 text-center">
          <div className="text-gray-500 mb-4">No units found for this course</div>
          <button
            onClick={() => setShowForm(true)}
            className="text-indigo-600 hover:text-indigo-900 text-sm font-medium"
          >
            Add the first unit for {selectedCourse.name}
          </button>
        </div>
      ) : (
        <div className="space-y-8">
          {unitsBySemester.map(({ semester, units: semesterUnits }) => (
            <div key={semester} className="bg-white shadow rounded-lg">
              <div className="px-6 py-4 border-b border-gray-200">
                <h3 className="text-lg font-medium text-gray-900">
                  {semester === '1.1' ? 'Year 1 - Semester 1' :
                   semester === '1.2' ? 'Year 1 - Semester 2' :
                   semester === '2.1' ? 'Year 2 - Semester 1' :
                   semester === '2.2' ? 'Year 2 - Semester 2' :
                   semester === '3.1' ? 'Year 3 - Semester 1' :
                   'Year 3 - Semester 2'}
                </h3>
                <p className="text-sm text-gray-500 mt-1">{semesterUnits.length} units</p>
              </div>
              <div className="p-6">
                {semesterUnits.length === 0 ? (
                  <p className="text-gray-500 text-center py-4">No units in this semester</p>
                ) : (
                  <div className="space-y-4">
                    {semesterUnits.map((unit) => (
                      <div key={unit.id} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50">
                        <div className="flex items-center space-x-4">
                          <div className="flex-shrink-0">
                            <span className="px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800">
                              {unit.code}
                            </span>
                          </div>
                          <div>
                            <div className="text-sm font-medium text-gray-900">{unit.name}</div>
                            <div className="text-sm text-gray-500">{unit.credit_hours} credit hours</div>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          <button
                            onClick={() => handleEdit(unit)}
                            className="text-indigo-600 hover:text-indigo-900 text-sm font-medium"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleDelete(unit.id)}
                            className="text-red-600 hover:text-red-900 text-sm font-medium"
                          >
                            Delete
                          </button>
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
    </div>
  );
}
