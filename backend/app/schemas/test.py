# backend/app/schemas/test.py
from __future__ import annotations

from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel, Field


class CreateTestIn(BaseModel):
    title: str = Field(min_length=1, max_length=120)
    unit_id: int
    group_ids: List[int]
    n_questions: int = 20
    open_at: Optional[datetime] = None
    close_at: Optional[datetime] = None
    is_active: bool = True


class TestOut(BaseModel):
    id: int
    title: str
    teacher_id: int
    unit_id: int
    n_questions: int
    open_at: Optional[datetime] = None
    close_at: Optional[datetime] = None
    is_active: bool
    created_at: datetime
    group_ids: List[int]
