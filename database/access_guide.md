# Database Access Guide

## Direct MySQL Connection Methods

### Method 1: MySQL Command Line
```bash
# Connect to MySQL
mysql -u root -p

# Select the database
USE eduschedule;

# View all tables
SHOW TABLES;

# View table structure
DESCRIBE users;

# Run queries
SELECT * FROM users LIMIT 5;
SELECT COUNT(*) FROM courses;
```

### Method 2: MySQL Workbench (GUI)
1. Open MySQL Workbench
2. Create new connection:
   - Hostname: localhost
   - Port: 3306
   - Username: root
   - Password: your_mysql_password
3. Connect and select `eduschedule` database
4. Use the query editor to run SQL commands

### Method 3: phpMyAdmin (if using XAMPP/WAMP)
1. Open http://localhost/phpmyadmin
2. Select `eduschedule` database
3. Browse tables or run SQL queries

### Method 4: VS Code with MySQL Extension
1. Install MySQL extension in VS Code
2. Add connection:
   - Host: localhost
   - User: root
   - Password: your_mysql_password
   - Database: eduschedule

## Database Schema Overview

### Core Tables
- `users` - Authentication and role management
- `courses` - Academic courses (BSC-IT, BBA, etc.)
- `students` - Student profiles linked to users
- `lecturers` - Lecturer profiles linked to users
- `units` - Course units/subjects
- `rooms` - Classroom information
- `timetable` - Class schedules
- `class_sessions` - Individual class instances
- `notifications` - System notifications
- `activity_logs` - Audit trail

### Common Queries

#### View All Users
```sql
SELECT u.name, u.email, u.role, 
       s.reg_number, c.name as course_name, s.semester
FROM users u
LEFT JOIN students s ON u.id = s.user_id
LEFT JOIN courses c ON s.course_id = c.id
WHERE u.role = 'student';
```

#### View Today's Classes
```sql
SELECT t.day_of_week, t.start_time, t.end_time,
       u.name as unit_name, c.name as course_name,
       lu.name as lecturer_name, r.name as room_name
FROM timetable t
JOIN units u ON t.unit_id = u.id
JOIN courses c ON t.course_id = c.id
JOIN lecturers l ON t.lecturer_id = l.id
JOIN users lu ON l.user_id = lu.id
JOIN rooms r ON t.room_id = r.id
WHERE t.day_of_week = DAYNAME(CURDATE())
ORDER BY t.start_time;
```

#### Check Room Availability
```sql
SELECT r.name, r.building, r.capacity, r.room_type
FROM rooms r
WHERE r.is_active = true
ORDER BY r.building, r.name;
```

#### View Recent Activity
```sql
SELECT al.action, al.details, al.performed_at,
       u.name as user_name
FROM activity_logs al
JOIN users u ON al.user_id = u.id
ORDER BY al.performed_at DESC
LIMIT 10;
```

## Security Notes

### Password Hashing
All user passwords are hashed with bcryptjs. To verify:
```javascript
import bcrypt from 'bcryptjs';
const valid = await bcrypt.compare(password, hashedPassword);
```

### Environment Variables
Database credentials are stored in `.env.local`:
```env
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=eduschedule
```

## Troubleshooting

### Can't Connect
1. Ensure MySQL server is running
2. Check credentials in `.env.local`
3. Verify database name is `eduschedule`

### Permission Denied
1. Check MySQL user has proper privileges
2. Ensure database user can access the `eduschedule` database

### Table Not Found
1. Run the schema import: `mysql -u root -p < database/schema.sql`
2. Verify database was created: `SHOW DATABASES;`

## Data Backup

### Export Database
```bash
mysqldump -u root -p eduschedule > backup.sql
```

### Import Database
```bash
mysql -u root -p eduschedule < backup.sql
```

## Performance Tips

1. Use indexes on frequently queried columns
2. Limit results with LIMIT clause
3. Use EXPLAIN to analyze query performance
4. Consider connection pooling for high traffic
