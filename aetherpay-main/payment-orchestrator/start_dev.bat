@echo off
echo Starting Payment Orchestration Platform...

:: Add portable Node.js to PATH for this session only
set "PATH=%~dp0..\node_dist\node-v20.11.0-win-x64;%PATH%"

echo Node Version:
node -v

echo Starting services...
start "Backend" cmd /k "cd backend && npm run dev"
start "Frontend" cmd /k "cd frontend && npm run dev"

echo Services started!
echo Backend: http://localhost:3001
echo Frontend: http://localhost:3000
