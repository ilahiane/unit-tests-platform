# Unit Tests Platform (Admin/Teacher/Student)

## Run (Docker)
1) Copy env:
   cp .env.example .env

2) Start:
   docker compose up --build

3) Migrate + Seed:
   docker compose exec api alembic upgrade head
   docker compose exec api python -m app.seed

## URLs
- Frontend: http://localhost:5173
- API: http://localhost:8000
- Swagger: http://localhost:8000/docs

## Demo accounts
- ADMIN   admin@demo.com   admin123
- TEACHER teacher@demo.com teacher123
- STUDENT student@demo.com student123

## Run on school Wi-Fi (other PCs)
Assume server PC IP is: 192.168.X.Y

1) In `.env` set:
   FRONTEND_ORIGIN=http://192.168.X.Y:5173
   VITE_API_BASE=http://192.168.X.Y:8000

2) Restart:
   docker compose up --build

3) On student PCs open:
   http://192.168.X.Y:5173

Notes:
- API listens on 0.0.0.0 inside container and is exposed on port 8000.
- CORS is controlled by FRONTEND_ORIGIN (must match the URL used by students).
