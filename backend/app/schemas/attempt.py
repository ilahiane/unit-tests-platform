# backend/app/schemas/attempt.py
from pydantic import BaseModel
from typing import Any, Dict, List, Optional, Literal
from datetime import datetime

QuestionType = Literal["TF", "SINGLE", "MULTI"]


class StartOutQuestion(BaseModel):
    attempt_question_id: int
    order_index: int
    question_id: int
    type: QuestionType
    statement: str
    options: Optional[Any] = None
    image_url: Optional[str] = None

    # ✅ réponses déjà sauvegardées (dict en général, mais Any = plus robuste)
    student_answer: Optional[Any] = None

    # ✅ partie (Grammaire / ... / الإملاء)
    part: Optional[str] = None


class StartAttemptOut(BaseModel):
    attempt_id: int
    status: str
    questions: List[StartOutQuestion]


class AnswerIn(BaseModel):
    answer: Dict[str, Any]


class AttemptOut(BaseModel):
    id: int
    test_id: int
    student_id: int
    status: str
    score: Optional[float] = None
    started_at: datetime
    submitted_at: Optional[datetime] = None


class ReviewItem(BaseModel):
    order_index: int
    question_id: int
    type: QuestionType
    statement: str
    options: Optional[Any] = None
    image_url: Optional[str] = None

    student_answer: Optional[Any] = None
    correct_answer: Any
    is_correct: Optional[bool] = None
    explanation: str = ""

    part: Optional[str] = None


class AttemptReviewOut(BaseModel):
    attempt: AttemptOut
    items: List[ReviewItem]
