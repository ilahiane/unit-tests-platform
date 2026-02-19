from __future__ import annotations
from typing import Optional
from sqlmodel import SQLModel, Field

class TestGroup(SQLModel, table=True):
    __tablename__ = "test_groups"

    id: Optional[int] = Field(default=None, primary_key=True)
    test_id: int = Field(index=True)
    group_id: int = Field(index=True)
