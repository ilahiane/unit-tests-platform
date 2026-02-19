from datetime import datetime, timezone
from typing import Optional, Any, Dict
from sqlmodel import SQLModel, Field, Column
from sqlalchemy import DateTime
from sqlalchemy.dialects.postgresql import JSONB

from .enums import QuestionType

class Question(SQLModel, table=True):
    __tablename__ = "questions"

    id: Optional[int] = Field(default=None, primary_key=True)
    unit_id: int = Field(foreign_key="units.id", index=True)

    # ✅ NEW: partie (Français: Grammaire/Lexique/Conjugaison/Orthographe
    # Arabe: الصرف و التحويل/التراكيب/الإملاء)
    part: Optional[str] = Field(default=None, index=True)

    type: QuestionType = Field(index=True)
    statement: str

    options: Optional[Dict[str, Any]] = Field(default=None, sa_column=Column(JSONB))
    correct_answer: Dict[str, Any] = Field(sa_column=Column(JSONB))

    explanation: str = Field(default="")
    image_url: Optional[str] = Field(default=None)

    is_active: bool = Field(default=True, index=True)

    created_at: datetime = Field(
        sa_column=Column(DateTime(timezone=True), nullable=False),
        default_factory=lambda: datetime.now(timezone.utc),
    )
    updated_at: datetime = Field(
        sa_column=Column(DateTime(timezone=True), nullable=False),
        default_factory=lambda: datetime.now(timezone.utc),
    )
