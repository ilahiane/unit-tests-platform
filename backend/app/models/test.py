# backend/app/models/test.py
from __future__ import annotations

from datetime import datetime, timezone
from typing import Optional

from sqlmodel import SQLModel, Field


class Test(SQLModel, table=True):
    __tablename__ = "tests"

    id: Optional[int] = Field(default=None, primary_key=True)

    teacher_id: int = Field(index=True)
    unit_id: int = Field(index=True)

    title: str = Field(default="Test", max_length=120, nullable=False)

    n_questions: int = Field(default=20)
    open_at: Optional[datetime] = None
    close_at: Optional[datetime] = None
    is_active: bool = Field(default=True)

    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc), nullable=False)
