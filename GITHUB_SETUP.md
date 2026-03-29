# GitHub Setup Guide for eduSchedule

## Step 1: Install Git (if not already installed)

### Download Git
- Go to: https://git-scm.com/download/win
- Download and run the installer
- Restart your terminal/command prompt

### Verify Installation
```bash
git --version
```

### Configure Git
```bash
git config --global user.name "Your Name"
git config --global user.email "your.email@example.com"
```

## Step 2: Initialize Git Repository

```bash
# Navigate to your project directory
cd c:\Users\Anitasandra\OneDrive\Documents\Scheduling\edu-schedule

# Initialize git repository
git init

# Add all files to staging
git add .

# Create initial commit
git commit -m "Initial commit: eduSchedule academic management system"
```

## Step 3: Connect to GitHub

```bash
# Add remote repository
git remote add origin https://github.com/AbigailVivianNdegwa/eduSchedule.git

# Set main branch
git branch -M main

# Push to GitHub
git push -u origin main
```

## Step 4: If You Get Authentication Errors

### Option A: Use Personal Access Token
1. Go to GitHub → Settings → Developer settings → Personal access tokens
2. Generate new token with `repo` permissions
3. Use token as password when prompted

### Option B: Use GitHub CLI (Recommended)
```bash
# Install GitHub CLI
winget install GitHub.cli

# Login to GitHub
gh auth login

# Push to repository
git push -u origin main
```

## Step 5: Create .gitignore (Important!)

Create a `.gitignore` file to exclude sensitive files:

```gitignore
# Dependencies
/node_modules
/.pnp
.pnp.js

# Testing
/coverage

# Next.js
/.next/
/out/

# Production
/build

# Environment variables
.env
.env.local
.env.development.local
.env.test.local
.env.production.local

# Debug
npm-debug.log*
yarn-debug.log*
yarn-error.log*

# OS generated files
.DS_Store
.DS_Store?
._*
.Spotlight-V100
.Trashes
ehthumbs.db
Thumbs.db

# IDE
.vscode/
.idea/
*.swp
*.swo

# Logs
*.log
```

## Troubleshooting

### "git is not recognized" Error
1. Restart your terminal after installing Git
2. Add Git to PATH: `C:\Program Files\Git\cmd`
3. Reopen terminal

### Authentication Failed
1. Use Personal Access Token instead of password
2. Or use GitHub CLI: `gh auth login`

### "Remote origin already exists"
```bash
git remote remove origin
git remote add origin https://github.com/AbigailVivianNdegwa/eduSchedule.git
```

### "Push rejected" (if repository has content)
```bash
git pull origin main --allow-unrelated-histories
git push -u origin main
```

## Complete Commands Summary

```bash
# 1. Install Git (if needed)
# Download from https://git-scm.com/download/win

# 2. Configure Git
git config --global user.name "Your Name"
git config --global user.email "your.email@example.com"

# 3. Initialize repository
git init
git add .
git commit -m "Initial commit: eduSchedule system"

# 4. Connect to GitHub
git remote add origin https://github.com/AbigailVivianNdegwa/eduSchedule.git
git branch -M main

# 5. Push to GitHub
git push -u origin main
```

## Security Notes

⚠️ **Important**: Your `.env.local` file contains sensitive information:
- Database passwords
- Email credentials
- NextAuth secrets

Make sure it's in `.gitignore` and never committed to GitHub!
