# backend/app/services/test_generation.py
from __future__ import annotations

from datetime import datetime, timezone
from typing import Optional, List, Tuple, Set

from sqlmodel import Session, select
from sqlalchemy import func, and_

from ..models import (
    StudentProfile,
    Test,
    TestGroup,
    Unit,
    Subject,
    Question,
    Attempt,
    AttemptQuestion,
    AttemptStatus,
)


def ensure_student_in_test_group(session: Session, test_id: int, student_id: int) -> None:
    sp = session.exec(select(StudentProfile).where(StudentProfile.user_id == student_id)).first()
    if not sp:
        raise ValueError("Student profile missing")

    ok = session.exec(
        select(TestGroup.test_id)
        .where(TestGroup.test_id == test_id, TestGroup.group_id == sp.group_id)
    ).first()

    if not ok:
        raise PermissionError("Not in allowed group")


def load_existing_started_attempt(session: Session, test_id: int, student_id: int) -> Optional[Attempt]:
    row = session.exec(
        select(Attempt)
        .where(Attempt.test_id == test_id, Attempt.student_id == student_id)
        .order_by(Attempt.id.desc())
    ).first()

    if not row:
        return None

    st = row.status.value if hasattr(row.status, "value") else str(row.status)
    st = str(st).strip().upper()
    if "." in st:
        st = st.split(".")[-1]

    return row if st == "STARTED" else None


def _normalize(s: str) -> str:
    return " ".join(str(s or "").strip().split()).lower()


def _subject_parts(subject_name: str) -> Optional[List[str]]:
    sn = _normalize(subject_name)

    # French
    if sn in ("français", "francais", "french"):
        return ["Conjugaison", "Grammaire", "Orthographe", "Vocabulaire"]

    # Arabic (ajoute العربية si besoin)
    if sn in ("arabe", "arabic", "العربية"):
        return ["التراكيب", "الصرف و التحويل", "الإملاء"]

    return None


def _split_counts(n: int, k: int) -> List[int]:
    base = n // k
    rem = n % k
    out = [base] * k
    for i in range(rem):
        out[i] += 1
    return out


def _pick_questions_for_part(
    session: Session,
    unit_id: int,
    part: str,
    qty: int,
    used: Set[int],
) -> List[int]:
    if qty <= 0:
        return []

    conds = [
        Question.unit_id == unit_id,
        Question.is_active == True,  # noqa
        # match "part" plus robuste (trim+lower)
        func.lower(func.trim(Question.part)) == func.lower(part.strip()),
    ]
    if used:
        conds.append(Question.id.notin_(used))

    rows = session.exec(
        select(Question.id)
        .where(and_(*conds))
        .order_by(func.random())
        .limit(qty)
    ).all()

    return list(rows)


def _pick_questions_any(
    session: Session,
    unit_id: int,
    qty: int,
    used: Set[int],
) -> List[int]:
    if qty <= 0:
        return []

    conds = [
        Question.unit_id == unit_id,
        Question.is_active == True,  # noqa
    ]
    if used:
        conds.append(Question.id.notin_(used))

    rows = session.exec(
        select(Question.id)
        .where(and_(*conds))
        .order_by(func.random())
        .limit(qty)
    ).all()

    return list(rows)


def create_frozen_attempt(session: Session, test: Test, student_id: int) -> Tuple[Attempt, List[AttemptQuestion]]:
    """
    Create attempt + frozen attempt_questions.
    Special:
      - Français: split N across 4 parts
      - Arabe: split N across 3 parts
    Otherwise:
      - random N from unit
    """

    # ✅ resumable: si déjà STARTED → on retourne l'existant
    existing = load_existing_started_attempt(session, test.id, student_id)
    if existing:
        aqs = session.exec(
            select(AttemptQuestion)
            .where(AttemptQuestion.attempt_id == existing.id)
            .order_by(AttemptQuestion.order_index)
        ).all()
        return existing, list(aqs)

    unit = session.get(Unit, test.unit_id)
    if not unit:
        raise ValueError("Unit not found")

    subj = session.get(Subject, unit.subject_id)
    subject_name = getattr(subj, "name", "") if subj else ""

    n = int(getattr(test, "n_questions", 20) or 20)
    if n <= 0:
        n = 20

    parts = _subject_parts(subject_name)

    chosen: List[int] = []
    used: Set[int] = set()

    if parts:
        counts = _split_counts(n, len(parts))

        # 1) pick per part
        for part, qty in zip(parts, counts):
            got = _pick_questions_for_part(session, unit.id, part, qty, used)
            chosen.extend(got)
            used.update(got)

        # 2) fill missing from any remaining in unit
        missing = n - len(chosen)
        if missing > 0:
            fill = _pick_questions_any(session, unit.id, missing, used)
            chosen.extend(fill)
            used.update(fill)
    else:
        chosen = _pick_questions_any(session, unit.id, n, used)

    if len(chosen) < n:
        raise ValueError(f"Not enough questions in this chapter/unit (needed {n}, got {len(chosen)})")

    import random
    random.shuffle(chosen)

    attempt = Attempt(
        test_id=test.id,
        student_id=student_id,
        status=AttemptStatus.STARTED,
        score=None,
        started_at=datetime.now(timezone.utc),
        submitted_at=None,
    )
    session.add(attempt)
    session.commit()
    session.refresh(attempt)

    aqs: List[AttemptQuestion] = []
    # ✅ order_index 0-based (plus standard)
    for i, qid in enumerate(chosen[:n]):  # i = 0..n-1
        aq = AttemptQuestion(attempt_id=attempt.id, question_id=qid, order_index=i)
        session.add(aq)
        aqs.append(aq)

    session.commit()
    return attempt, aqs
