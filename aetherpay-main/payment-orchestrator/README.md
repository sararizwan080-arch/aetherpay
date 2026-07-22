# Payment Orchestration Platform

A production-ready payment orchestration platform for high-risk EU merchants.

## Structure
- `backend/`: Node.js/Express + TypeScript
- `frontend/`: Next.js 14 + TypeScript
- `docker-compose.yml`: Infrastructure (Postgres + Redis)

## Getting Started

### Prerequisites
- Node.js 20+
- Docker & Docker Compose

### Setup
1. Install dependencies:
   ```bash
   cd backend && npm install
   cd ../frontend && npm install
   ```
2. Start infrastructure:
   ```bash
   docker-compose up -d
   ```
3. Run development servers:
   - Backend: `cd backend && npm run dev`
   - Frontend: `cd frontend && npm run dev`
