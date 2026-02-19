import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from .core.config import settings
from .api.routers.auth import router as auth_router
from .api.routers.students import router as student_router
from .api.routers.teacher import router as teacher_router
from .api.routers.admin import router as admin_router
from .api.routers.files import router as files_router

app = FastAPI(title=settings.APP_NAME)

# ✅ Autoriser DEV (5173) + PROD (8080)
# Option A: liste fixe (simple et robuste)
allowed_origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://192.168.4.165:5173",

    "http://localhost:8080",
    "http://127.0.0.1:8080",
    "http://192.168.4.165:8080",
]



# Option B (si tu veux piloter via .env):
# FRONTEND_ORIGIN=http://localhost:5173,http://localhost:8080
# raw = os.getenv("FRONTEND_ORIGIN", "")
# if raw.strip():
#     allowed_origins = [x.strip() for x in raw.split(",") if x.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=settings.UPLOAD_DIR), name="uploads")

app.include_router(auth_router)
app.include_router(student_router)
app.include_router(teacher_router)
app.include_router(admin_router)
app.include_router(files_router)

@app.get("/health")
def health():
    return {"ok": True}
