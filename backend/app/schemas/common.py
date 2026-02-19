from pydantic import BaseModel

class ApiError(BaseModel):
    code: str
    message: str

class Ok(BaseModel):
    ok: bool = True
