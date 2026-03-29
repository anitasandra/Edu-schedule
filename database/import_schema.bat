@echo off
echo Importing eduSchedule database schema...
echo.

REM Check if MySQL is available
mysql --version >nul 2>&1
if errorlevel 1 (
    echo ERROR: MySQL is not installed or not in PATH
    echo Please install MySQL and add it to your PATH
    pause
    exit /b 1
)

echo Please enter your MySQL root password:
mysql -u root -p < database\schema.sql

if errorlevel 1 (
    echo ERROR: Failed to import database schema
    echo Please check your MySQL password and ensure MySQL server is running
    pause
    exit /b 1
)

echo.
echo Database schema imported successfully!
echo.
pause
