# eduSchedule - Setup & Running Instructions

## Prerequisites

Before you begin, ensure you have the following installed:

1. **Node.js** (version 18 or higher)
   - Download from: https://nodejs.org/
   - Verify installation: `node --version`

2. **MySQL Server** (version 8.0 or higher)
   - Download from: https://dev.mysql.com/downloads/mysql/
   - Or use XAMPP/WAMP for Windows
   - Verify installation: `mysql --version`

3. **Git** (for cloning if needed)
   - Download from: https://git-scm.com/

## Step-by-Step Setup Guide

### 1. Database Setup

#### Option A: Using MySQL Command Line
```bash
# Open MySQL command line
mysql -u root -p

# Create the database and run the schema
SOURCE database/schema.sql;

# Exit MySQL
EXIT;
```

#### Option B: Using MySQL Workbench
1. Open MySQL Workbench
2. Connect to your MySQL server
3. Go to File → Run SQL Script
4. Select `database/schema.sql`
5. Execute the script

#### Option C: Using XAMPP/WAMP
1. Start Apache and MySQL services
2. Open phpMyAdmin (http://localhost/phpmyadmin)
3. Click "Import" tab
4. Choose `database/schema.sql`
5. Click "Go"

### 2. Environment Configuration

1. **Copy the environment template:**
   ```bash
   cp env-example.txt .env.local
   ```

2. **Edit `.env.local` with your configuration:**
   ```env
   # Database Configuration
   DB_HOST=localhost
   DB_USER=root
   DB_PASSWORD=your_mysql_password
   DB_NAME=eduschedule
   
   # NextAuth Configuration
   NEXTAUTH_SECRET=generate_a_random_secret_here
   NEXTAUTH_URL=http://localhost:3000
   
   # Email Configuration (Optional - for notifications)
   EMAIL_HOST=smtp.gmail.com
   EMAIL_PORT=587
   EMAIL_USER=your_email@gmail.com
   EMAIL_PASS=your_gmail_app_password
   ```

3. **Generate NextAuth Secret:**
   ```bash
   # Run this in your terminal to generate a secure secret
   openssl rand -base64 32
   ```
   Copy the output to `NEXTAUTH_SECRET` in your `.env.local`

4. **Email Setup (Optional but recommended):**
   - For Gmail: Enable 2-factor authentication
   - Generate an App Password: https://myaccount.google.com/apppasswords
   - Use the App Password for `EMAIL_PASS`

### 3. Install Dependencies

```bash
# Install all required packages
npm install
```

### 4. Seed the Database

```bash
# Run the seed script to populate with sample data
npm run seed
```

This will create:
- 1 admin user
- 3 lecturers
- 10 students
- 2 courses
- 6 units
- 5 rooms
- Sample timetable entries

### 5. Start the Application

```bash
# Start the development server
npm run dev
```

The application will be available at: **http://localhost:3000**

## Login Credentials

After running the seed script, use these credentials to login:

### Admin Account
- **Email**: admin@eduschedule.edu
- **Password**: admin123
- **Access**: Full system administration

### Lecturer Account
- **Email**: john.smith@eduschedule.edu
- **Password**: lecturer123
- **Access**: Class management, check-in, cancellation

### Student Account
- **Email**: student1@eduschedule.edu
- **Password**: student123
- **Access**: View timetable, receive notifications

## Testing the System

### 1. Admin Features
- Login as admin
- View dashboard statistics
- Add new users/courses/rooms
- Create timetable entries
- Generate reports

### 2. Lecturer Features
- Login as lecturer
- View assigned classes
- Test check-in functionality
- Cancel a class with reason
- View notifications

### 3. Student Features
- Login as student
- View personalized timetable
- Check notifications
- Verify course/semester filtering

## Troubleshooting

### Common Issues

#### 1. Database Connection Error
```
Error: connect ECONNREFUSED 127.0.0.1:3306
```
**Solution**: Ensure MySQL server is running and credentials in `.env.local` are correct.

#### 2. NextAuth Error
```
Error: NEXTAUTH_SECRET is not set
```
**Solution**: Generate and set `NEXTAUTH_SECRET` in `.env.local`.

#### 3. Permission Denied
```
Error: Access denied for user 'root'@'localhost'
```
**Solution**: Check MySQL password in `.env.local` and ensure user has privileges.

#### 4. Port Already in Use
```
Error: listen EADDRINUSE :::3000
```
**Solution**: Either stop the process using port 3000 or change the port:
```bash
# Kill process on port 3000 (Windows)
netstat -ano | findstr :3000
taskkill /PID <PID> /F

# Or run on different port
npm run dev -- -p 3001
```

#### 5. Seed Script Fails
```
Error: ER_ACCESS_DENIED_ERROR
```
**Solution**: Ensure MySQL user has CREATE, INSERT, DELETE privileges on the database.

### Database Reset

If you need to reset the database completely:
```bash
# Clear all data and re-seed
mysql -u root -p -e "DROP DATABASE IF EXISTS eduschedule;"
mysql -u root -p < database/schema.sql
npm run seed
```

## Development Notes

### File Structure
```
edu-schedule/
├── app/                    # Next.js app directory
│   ├── api/               # API routes
│   ├── dashboard/         # Role-specific dashboards
│   └── login/             # Authentication pages
├── lib/                   # Utility functions
├── database/              # SQL schema
├── scripts/               # Seed data
└── public/               # Static assets
```

### Key Configuration Files
- `.env.local` - Environment variables
- `middleware.js` - Route protection
- `lib/db.js` - Database connection
- `lib/email.js` - Email templates

### API Endpoints
- Authentication: `/api/auth/[...nextauth]`
- Users: `/api/users`
- Courses: `/api/courses`
- Units: `/api/units`
- Rooms: `/api/rooms`
- Timetable: `/api/timetable`
- Sessions: `/api/sessions/checkin`, `/api/sessions/cancel`
- Notifications: `/api/notifications`
- Reports: `/api/reports/*`

## Production Deployment

For production deployment, consider:

1. **Environment Variables**: Set production values
2. **Database**: Use production MySQL instance
3. **Build**: Run `npm run build`
4. **Start**: Run `npm start`
5. **Security**: Use HTTPS and secure database connections
6. **Email**: Use production email service

## Support

If you encounter any issues:

1. Check the console for error messages
2. Verify all environment variables are set
3. Ensure MySQL server is running
4. Check that the database schema was imported correctly
5. Review the troubleshooting section above

The system is designed to be robust and user-friendly. Most issues are related to configuration or database connectivity.
