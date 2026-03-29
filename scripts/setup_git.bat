@echo off
echo Git Setup and Verification Script
echo.

echo Step 1: Checking if Git is installed...
git --version >nul 2>&1
if errorlevel 1 (
    echo ERROR: Git is not installed or not in PATH
    echo.
    echo Please install Git from: https://git-scm.com/download/win
    echo.
    echo After installation, restart your terminal and run this script again.
    pause
    exit /b 1
)

echo ✅ Git is installed!
echo.

echo Step 2: Showing Git version...
git --version
echo.

echo Step 3: Checking if we're in the right directory...
echo Current directory: %CD%
echo.

echo Step 4: Initializing Git repository...
git init
echo.

echo Step 5: Adding all files...
git add .
echo.

echo Step 6: Creating initial commit...
git commit -m "Initial commit: eduSchedule academic management system"
echo.

echo Step 7: Adding remote repository...
git remote add origin https://github.com/AbigailVivianNdegwa/eduSchedule.git
echo.

echo Step 8: Setting main branch...
git branch -M main
echo.

echo Step 9: Ready to push to GitHub!
echo.
echo To complete the push, run: git push -u origin main
echo.
echo If prompted for credentials, use your GitHub username and password/token.
echo.

pause
