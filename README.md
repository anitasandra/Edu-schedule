# eduSchedule - Academic Schedule Monitoring & Optimization System

A comprehensive full-stack academic schedule management system built with Next.js, MySQL, and modern web technologies.

## Features

- **Role-Based Access Control**: Admin, Lecturer, and Student roles with appropriate permissions
- **Timetable Management**: Create, edit, and manage class schedules with conflict detection
- **Real-time Class Monitoring**: Lecturer check-in system and room status tracking
- **Class Cancellations**: Cancel classes with automatic notifications to students
- **Makeup Classes**: Schedule makeup sessions for cancelled classes
- **Notification System**: In-app and email notifications for important updates
- **Reporting & Analytics**: Generate PDF and Excel reports for missed/cancelled classes
- **Responsive Design**: Mobile-friendly interface using Tailwind CSS

## Tech Stack

- **Frontend**: Next.js 14+ (App Router), React, Tailwind CSS
- **Backend**: Next.js API Routes
- **Database**: MySQL with mysql2
- **Authentication**: NextAuth.js with Credentials Provider
- **Email**: Nodemailer
- **Reports**: jsPDF (PDF), xlsx (Excel)
- **Security**: bcryptjs for password hashing

## Installation

1. Clone the repository and install dependencies:
```bash
npm install
```

2. Set up environment variables by copying the example file:
```bash
cp env-example.txt .env.local
```

3. Configure your `.env.local` with your database and email settings:
```env
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=eduschedule
NEXTAUTH_SECRET=your_nextauth_secret
NEXTAUTH_URL=http://localhost:3000
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_app_password
```

4. Set up the MySQL database by running the schema:
```bash
mysql -u root -p < database/schema.sql
```

5. Seed the database with sample data:
```bash
npm run seed
```

## Getting Started

Start the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser.

## Login Credentials (after seeding)

- **Admin**: admin@eduschedule.edu / admin123
- **Lecturer**: john.smith@eduschedule.edu / lecturer123
- **Student**: student1@eduschedule.edu / student123

## Academic Structure

The system supports a 3-year program with 6 semesters:
- Year 1: Semester 1 (1.1), Semester 2 (1.2)
- Year 2: Semester 1 (2.1), Semester 2 (2.2)
- Year 3: Semester 1 (3.1), Semester 2 (3.2)

## Key Features by Role

### Admin
- Full CRUD operations on all entities
- User management (students, lecturers)
- Course and unit management
- Room management
- Timetable creation and management
- Report generation
- System analytics

### Lecturer
- View assigned units and schedule
- Check-in to start classes
- Cancel classes with reason
- View student notifications
- Manage makeup classes

### Student
- View personalized timetable
- Receive notifications for cancellations/makeup classes
- Track class status
- View room assignments

## API Routes

- `/api/auth/[...nextauth]` - NextAuth authentication
- `/api/users` - User management (admin only)
- `/api/courses` - Course management
- `/api/units` - Unit management
- `/api/rooms` - Room management
- `/api/timetable` - Timetable operations
- `/api/sessions/checkin` - Class check-in
- `/api/sessions/cancel` - Class cancellation
- `/api/notifications` - Notification management
- `/api/reports/*` - Report generation

## Database Schema

The system uses MySQL with the following main tables:
- `users` - Authentication and role management
- `courses` - Academic courses
- `units` - Course units/subjects
- `rooms` - Classroom management
- `timetable` - Class schedules
- `class_sessions` - Individual class instances
- `notifications` - System notifications
- `activity_logs` - Audit trail

## Security Features

- Password hashing with bcryptjs
- Role-based access control via middleware
- SQL injection prevention with parameterized queries
- Session management with NextAuth.js
- Input validation on all API endpoints

## License

This project is for educational purposes.
