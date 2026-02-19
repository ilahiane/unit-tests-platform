import os, uuid
from fastapi import APIRouter, Depends, UploadFile, File, HTTPException
from ...core.config import settings
from ...models import User
from ...core.rbac import require_role

router = APIRouter(prefix="/files", tags=["files"])

@router.post("/upload")
def upload_image(
    file: UploadFile = File(...),
    _: User = Depends(require_role(["ADMIN","TEACHER"])),
):
    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
    ext = os.path.splitext(file.filename or "")[1].lower()
    if ext not in [".png",".jpg",".jpeg",".webp"]:
        raise HTTPException(400, detail={"code":"INVALID_FILE","message":"Only images allowed"})
    name = f"{uuid.uuid4().hex}{ext}"
    path = os.path.join(settings.UPLOAD_DIR, name)
    with open(path, "wb") as f:
        f.write(file.file.read())
    return {"url": f"/uploads/{name}"}
