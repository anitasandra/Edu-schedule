@echo off
echo Fix GitHub Authentication Issues
echo.

echo Current Git Configuration:
echo ==========================
git config --global user.name
git config --global user.email
echo.

echo Step 1: Remove existing remote...
git remote remove origin
echo.

echo Step 2: Add your own remote repository...
echo.
echo IMPORTANT: Replace YOUR_USERNAME with your actual GitHub username
echo Example: https://github.com/YOUR_USERNAME/eduSchedule.git
echo.

set /p username="Enter your GitHub username: "
set /p reponame="Enter repository name (default: eduSchedule): "

if "%reponame%"=="" set reponame=eduSchedule

echo Adding remote: https://github.com/%username%/%reponame%.git
git remote add origin https://github.com/%username%/%reponame%.git
echo.

echo Step 3: Set main branch...
git branch -M main
echo.

echo Step 4: Ready to push!
echo.
echo Before pushing, make sure:
echo 1. You created the repository on GitHub: https://github.com/%username%/%reponame%
echo 2. The repository is empty or allows force push
echo.

echo Then run: git push -u origin main
echo.

pause
