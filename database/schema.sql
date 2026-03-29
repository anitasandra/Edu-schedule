CREATE DATABASE IF NOT EXISTS eduschedule;
USE eduschedule;

-- Users table (shared across all roles)
CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL, -- bcrypt hashed
  role ENUM('admin', 'lecturer', 'student') NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Courses (e.g., BSc Information Technology)
CREATE TABLE courses (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  code VARCHAR(50) UNIQUE NOT NULL,
  department VARCHAR(255),
  duration_years INT DEFAULT 3
);

-- Students (linked to users)
CREATE TABLE students (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL UNIQUE,
  reg_number VARCHAR(100) UNIQUE NOT NULL,
  course_id INT NOT NULL,
  semester ENUM('1.1','1.2','2.1','2.2','3.1','3.2') NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (course_id) REFERENCES courses(id)
);

-- Lecturers (linked to users)
CREATE TABLE lecturers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL UNIQUE,
  staff_id VARCHAR(100) UNIQUE NOT NULL,
  department VARCHAR(255),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Rooms / Classrooms
CREATE TABLE rooms (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  building VARCHAR(100),
  capacity INT NOT NULL,
  room_type ENUM('lecture_hall','lab','seminar_room','tutorial_room') DEFAULT 'lecture_hall',
  is_active BOOLEAN DEFAULT TRUE
);

-- Units / Subjects
CREATE TABLE units (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  code VARCHAR(50) UNIQUE NOT NULL,
  course_id INT NOT NULL,
  semester ENUM('1.1','1.2','2.1','2.2','3.1','3.2') NOT NULL,
  credit_hours INT DEFAULT 3,
  FOREIGN KEY (course_id) REFERENCES courses(id)
);

-- Lecturer Unit Assignments (Admin assigns lecturers to units)
CREATE TABLE lecturer_units (
  id INT AUTO_INCREMENT PRIMARY KEY,
  lecturer_id INT NOT NULL,
  unit_id INT NOT NULL,
  academic_year VARCHAR(20) NOT NULL, -- e.g., "2025/2026"
  semester ENUM('1.1','1.2','2.1','2.2','3.1','3.2') NOT NULL,
  FOREIGN KEY (lecturer_id) REFERENCES lecturers(id),
  FOREIGN KEY (unit_id) REFERENCES units(id),
  UNIQUE KEY unique_assignment (lecturer_id, unit_id, academic_year, semester)
);

-- Timetable Entries
CREATE TABLE timetable (
  id INT AUTO_INCREMENT PRIMARY KEY,
  unit_id INT NOT NULL,
  lecturer_id INT NOT NULL,
  room_id INT NOT NULL,
  course_id INT NOT NULL,
  semester ENUM('1.1','1.2','2.1','2.2','3.1','3.2') NOT NULL,
  academic_year VARCHAR(20) NOT NULL,
  day_of_week ENUM('Monday','Tuesday','Wednesday','Thursday','Friday','Saturday') NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  status ENUM('scheduled','active','cancelled','rescheduled','completed') DEFAULT 'scheduled',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (unit_id) REFERENCES units(id),
  FOREIGN KEY (lecturer_id) REFERENCES lecturers(id),
  FOREIGN KEY (room_id) REFERENCES rooms(id),
  FOREIGN KEY (course_id) REFERENCES courses(id)
);

-- Class Sessions (actual occurrences of timetable entries on specific dates)
CREATE TABLE class_sessions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  timetable_id INT NOT NULL,
  session_date DATE NOT NULL,
  status ENUM('scheduled','active','cancelled','completed','makeup') DEFAULT 'scheduled',
  checkin_time TIMESTAMP NULL,
  cancellation_reason TEXT NULL,
  cancelled_by INT NULL,
  makeup_session_id INT NULL,
  notes TEXT,
  FOREIGN KEY (timetable_id) REFERENCES timetable(id),
  FOREIGN KEY (cancelled_by) REFERENCES users(id)
);

-- Makeup Classes
CREATE TABLE makeup_classes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  original_session_id INT NOT NULL,
  timetable_id INT NOT NULL,
  room_id INT NOT NULL,
  makeup_date DATE NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  status ENUM('scheduled','completed','cancelled') DEFAULT 'scheduled',
  created_by INT NOT NULL,
  FOREIGN KEY (original_session_id) REFERENCES class_sessions(id),
  FOREIGN KEY (timetable_id) REFERENCES timetable(id),
  FOREIGN KEY (room_id) REFERENCES rooms(id),
  FOREIGN KEY (created_by) REFERENCES users(id)
);

-- Notifications
CREATE TABLE notifications (
  id INT AUTO_INCREMENT PRIMARY KEY,
  recipient_id INT NULL, -- NULL means broadcast to all in course/semester
  recipient_role ENUM('all','admin','lecturer','student') DEFAULT 'all',
  course_id INT NULL,
  semester ENUM('1.1','1.2','2.1','2.2','3.1','3.2') NULL,
  title VARCHAR(255) NOT NULL,
  message TEXT NOT NULL,
  type ENUM('cancellation','reschedule','makeup','general','checkin') DEFAULT 'general',
  is_read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (recipient_id) REFERENCES users(id),
  FOREIGN KEY (course_id) REFERENCES courses(id)
);

-- Activity Logs (for admin audit trail)
CREATE TABLE activity_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  action VARCHAR(255) NOT NULL,
  target_table VARCHAR(100),
  target_id INT,
  details TEXT,
  performed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id)
);
