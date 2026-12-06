# biologiya — 3D Inson Anatomiyasi Laboratoriyasi

Interaktiv 3D inson tanasi va barcha ichki organlarni o‘rganish platformasi (NestJS + MongoDB + Next.js + Three.js + Blender MCP).

## Arxitektura

- `backend/` — NestJS 12 + Mongoose (MongoDB) REST API va DTO validatsiyasi, `/assets` statik GLB serveri
- `frontend/` — Next.js 16 + TypeScript + Tailwind CSS + Three.js (`@react-three/fiber`, `@react-three/drei`)
- `assets/` — Blender 5.3 da yaratilgan `human_body.glb`, `human_anatomy.blend` va 13 ta animatsiyali organ `.glb` modellari

## Ishga tushirish

### 1. Backend (NestJS + MongoDB)
```bash
cd backend
npm install
npm run build
npm run start:prod
```
Backend `http://127.0.0.1:3001` portida ishlaydi (`GET /api/health`, `GET /api/systems`, `GET /api/organs`).

### 2. Frontend (Next.js + Three.js)
```bash
cd frontend
npm install
npm run build
npm run start -- -H 127.0.0.1 -p 3000
```
Frontend `http://127.0.0.1:3000` manzilida ochiladi.

## Testlar

- **Backend (Vitest E2E):** `cd backend && npx vitest run --config ./vitest.config.e2e.ts`
- **Frontend (Playwright E2E):** `cd frontend && npx playwright test`
