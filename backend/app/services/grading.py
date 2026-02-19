from typing import Dict, Any, List, Tuple
from sqlmodel import Session, select

from ..models import Attempt, AttemptQuestion, StudentAnswer, Question, AttemptStatus, QuestionType

def _tf_is_correct(student: Dict[str, Any], correct: Dict[str, Any]) -> bool:
    return bool(student.get("value")) == bool(correct.get("value"))

def _single_is_correct(student: Dict[str, Any], correct: Dict[str, Any]) -> bool:
    return str(student.get("value")) == str(correct.get("value"))

def _multi_is_correct(student: Dict[str, Any], correct: Dict[str, Any]) -> bool:
    s = set(student.get("values") or [])
    c = set(correct.get("values") or [])
    return s == c

def grade_attempt(session: Session, attempt_id: int) -> Tuple[float, int, int]:
    attempt = session.get(Attempt, attempt_id)
    if not attempt:
        raise ValueError("Attempt not found")
    if attempt.status != AttemptStatus.STARTED:
        raise ValueError("Attempt not STARTED")

    aqs = session.exec(
        select(AttemptQuestion).where(AttemptQuestion.attempt_id == attempt_id).order_by(AttemptQuestion.order_index)
    ).all()

    if not aqs:
        raise ValueError("No attempt questions")

    correct_count = 0
    total = len(aqs)

    # Map answers by attempt_question_id
    answers = session.exec(
        select(StudentAnswer).where(StudentAnswer.attempt_question_id.in_([aq.id for aq in aqs]))
    ).all()
    ans_map = {a.attempt_question_id: a for a in answers}

    for aq in aqs:
        q = session.get(Question, aq.question_id)
        if not q:
            continue

        a = ans_map.get(aq.id)
        if not a:
            continue  # unanswered => incorrect

        is_correct = False
        if q.type == QuestionType.TF:
            is_correct = _tf_is_correct(a.answer, q.correct_answer)
        elif q.type == QuestionType.SINGLE:
            is_correct = _single_is_correct(a.answer, q.correct_answer)
        elif q.type == QuestionType.MULTI:
            is_correct = _multi_is_correct(a.answer, q.correct_answer)

        a.is_correct = is_correct
        session.add(a)
        if is_correct:
            correct_count += 1

    score = round((correct_count / total) * 20.0, 2)
    attempt.score = score
    attempt.status = AttemptStatus.SUBMITTED
    session.add(attempt)
    session.commit()

    return score, correct_count, total
