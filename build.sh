#!/usr/bin/env bash
# exit on error
set -o errexit

# 1. Build React frontend
echo "Building React frontend..."
cd frontend
npm install
npm run build
cd ..

# 2. Build Python backend dependencies
echo "Installing Python dependencies..."
pip install -r backend/requirements.txt

# 3. Seed SQLite Database (idempotent, skips if already seeded)
echo "Initializing and seeding database if needed..."
python backend/seed.py

echo "Build completed successfully!"
