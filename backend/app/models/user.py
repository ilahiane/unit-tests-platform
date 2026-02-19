from datetime import datetime, timezone
from typing import Optional
from sqlmodel import SQLModel, Field, Column
from sqlalchemy import DateTime

from .enums import Role

class User(SQLModel, table=True):
    __tablename__ = "users"
    id: Optional[int] = Field(default=None, primary_key=True)
    full_name: str
    email: str = Field(index=True, unique=True)
    password_hash: str
    role: Role = Field(index=True)
    is_active: bool = Field(default=True, index=True)
    created_at: datetime = Field(
        sa_column=Column(DateTime(timezone=True), nullable=False),
        default_factory=lambda: datetime.now(timezone.utc),
    )

class StudentProfile(SQLModel, table=True):
    __tablename__ = "student_profiles"
    user_id: int = Field(primary_key=True, foreign_key="users.id")
    group_id: int = Field(index=True, foreign_key="groups.id")

class TeacherProfile(SQLModel, table=True):
    __tablename__ = "teacher_profiles"
    user_id: int = Field(primary_key=True, foreign_key="users.id")
