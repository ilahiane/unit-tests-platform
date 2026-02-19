from datetime import datetime, timezone
from typing import Optional, Any, Dict
from sqlmodel import SQLModel, Field, Column
from sqlalchemy import DateTime
from sqlalchemy.dialects.postgresql import JSONB

from .enums import AttemptStatus

class Attempt(SQLModel, table=True):
    __tablename__ = "attempts"
    id: Optional[int] = Field(default=None, primary_key=True)
    test_id: int = Field(foreign_key="tests.id", index=True)
    student_id: int = Field(foreign_key="users.id", index=True)
    status: AttemptStatus = Field(default=AttemptStatus.STARTED, index=True)
    score: Optional[float] = Field(default=None)
    started_at: datetime = Field(
        sa_column=Column(DateTime(timezone=True), nullable=False),
        default_factory=lambda: datetime.now(timezone.utc),
    )
    submitted_at: Optional[datetime] = Field(default=None, sa_column=Column(DateTime(timezone=True)))

class AttemptQuestion(SQLModel, table=True):
    __tablename__ = "attempt_questions"
    id: Optional[int] = Field(default=None, primary_key=True)
    attempt_id: int = Field(foreign_key="attempts.id", index=True)
    question_id: int = Field(foreign_key="questions.id", index=True)
    order_index: int = Field(index=True)

class StudentAnswer(SQLModel, table=True):
    __tablename__ = "student_answers"
    id: Optional[int] = Field(default=None, primary_key=True)
    attempt_question_id: int = Field(foreign_key="attempt_questions.id", index=True, unique=True)
    answer: Dict[str, Any] = Field(sa_column=Column(JSONB))
    is_correct: Optional[bool] = Field(default=None, index=True)
    answered_at: datetime = Field(
        sa_column=Column(DateTime(timezone=True), nullable=False),
        default_factory=lambda: datetime.now(timezone.utc),
    )
