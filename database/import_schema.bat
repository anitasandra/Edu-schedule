@echo off
echo Importing eduSchedule database schema...
echo.

REM Check if MySQL is available (XAMPP path)
"C:\xampp\mysql\bin\mysql" --version >nul 2>&1
if errorlevel 1 (
    REM Try alternative XAMPP path
    "C:\xampp2\mysql\bin\mysql" --version >nul 2>&1
    if errorlevel 1 (
        echo ERROR: MySQL is not installed or not found in XAMPP
        echo Please ensure XAMPP is installed and MySQL service is running
        echo.
        echo Manual import steps:
        echo 1. Open phpMyAdmin: http://localhost/phpmyadmin
        echo 2. Select 'eduschedule' database
        echo 3. Click 'Import' tab
        echo 4. Choose 'database\schema.sql'
        echo 5. Click 'Go'
        pause
        exit /b 1
    ) else (
        set MYSQL_PATH="C:\xampp2\mysql\bin\mysql"
    )
) else (
    set MYSQL_PATH="C:\xampp\mysql\bin\mysql"
)

echo Found MySQL at: %MYSQL_PATH%
echo.

echo Please enter your MySQL root password:
echo (If no password, just press Enter)
echo.

%MYSQL_PATH% -u root -p < database\schema.sql

if errorlevel 1 (
    echo.
    echo ERROR: Failed to import database schema
    echo.
    echo Possible causes:
    echo 1. Incorrect MySQL password
    echo 2. MySQL service not running
    echo 3. Database 'eduschedule' doesn't exist
    echo.
    echo Troubleshooting:
    echo - Check XAMPP Control Panel, ensure MySQL is running
    echo - Try manual import via phpMyAdmin: http://localhost/phpmyadmin
    pause
    exit /b 1
)

echo.
echo Database schema imported successfully!
echo.
echo You can now run 'npm run seed' to populate with sample data.
echo.
pause
