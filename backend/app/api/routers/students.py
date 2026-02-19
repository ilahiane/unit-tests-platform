# backend/app/api/routers/students.py
from __future__ import annotations

from datetime import datetime, timezone
from typing import List, Optional, Any, Dict

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, EmailStr
from sqlmodel import Session, select

from ...db.session import get_session
from ...models import (
    User,
    StudentProfile,
    Role,
    Test,
    TestGroup,
    Unit,
    Question,
    Attempt,
    AttemptQuestion,
    StudentAnswer,
    AttemptStatus,
    Level,
    Group,
)
from ...schemas.auth import TokenOut
from ...schemas.attempt import StartAttemptOut, StartOutQuestion, AnswerIn
from ...core.security import hash_password, create_access_token, create_refresh_token
from ..deps import get_current_user
from ...services.test_generation import (
    ensure_student_in_test_group,
    load_existing_started_attempt,
    create_frozen_attempt,
)

router = APIRouter(prefix="/student", tags=["student"])


# -------------------------
# Helpers
# -------------------------

def role_to_str(role: Any) -> str:
    return role.value if hasattr(role, "value") else str(role)


def status_to_str(st: Any) -> str:
    s = st.value if hasattr(st, "value") else str(st)
    return str(s).strip()


def is_started(st: Any) -> bool:
    s = status_to_str(st).upper().strip()
    if "." in s:
        s = s.split(".")[-1]
    return s == "STARTED"


def is_submitted(st: Any) -> bool:
    s = status_to_str(st).upper().strip()
    if "." in s:
        s = s.split(".")[-1]
    return s == "SUBMITTED"


def qtype_to_literal(v: Any) -> str:
    if v is None:
        return "SINGLE"
    s = v.value if hasattr(v, "value") else str(v)
    s = str(s).strip()
    if "." in s:
        s = s.split(".")[-1]
    s = s.strip().upper()
    if s not in ("TF", "SINGLE", "MULTI"):
        return "SINGLE"
    return s


def get_student_profile(session: Session, user_id: int) -> Optional[StudentProfile]:
    return session.exec(select(StudentProfile).where(StudentProfile.user_id == user_id)).first()


def _as_bool(v: Any) -> Optional[bool]:
    if isinstance(v, bool):
        return v
    if isinstance(v, (int, float)):
        return bool(v)
    if isinstance(v, str):
        s = v.strip().lower()
        if s in ("true", "1", "yes", "vrai"):
            return True
        if s in ("false", "0", "no", "faux"):
            return False
    return None


def _norm_str(v: Any) -> Optional[str]:
    if v is None:
        return None
    s = str(v).strip()
    if not s:
        return None
    s = " ".join(s.split())
    return s


def _norm_multi_list(v: Any) -> List[str]:
    if v is None:
        return []

    if isinstance(v, dict):
        if isinstance(v.get("values"), list):
            return [_norm_str(x) for x in v["values"] if _norm_str(x)]
        if isinstance(v.get("value"), list):
            return [_norm_str(x) for x in v["value"] if _norm_str(x)]
        if v.get("value") is not None:
            one = _norm_str(v.get("value"))
            return [one] if one else []
        return []

    if isinstance(v, str):
        one = _norm_str(v)
        return [one] if one else []

    if isinstance(v, list):
        out: List[str] = []
        for x in v:
            if isinstance(x, dict):
                out.append(_norm_str(x.get("id") or x.get("value") or x.get("text") or x.get("label")))
            else:
                out.append(_norm_str(x))
        return [x for x in out if x]

    return []


def _to_aware_utc(dt: Any) -> Optional[datetime]:
    """
    Convertit un datetime "naive" (sans tz) en UTC aware, et
    convertit un datetime aware vers UTC.
    """
    if dt is None:
        return None
    if not isinstance(dt, datetime):
        return None
    if dt.tzinfo is None or dt.tzinfo.utcoffset(dt) is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


def normalize_options(opts: Any) -> Optional[Dict[str, str]]:
    """
    Normalise options en dict:
    - dict => ok
    - list [{id,text}, ...] => dict {id: text}
    - list ["x","y"] => dict {"A":"x","B":"y"}
    """
    if opts is None:
        return None

    if isinstance(opts, dict):
        return {str(k): str(v) for k, v in opts.items()}

    if isinstance(opts, list):
        if all(isinstance(x, dict) for x in opts):
            out: Dict[str, str] = {}
            for x in opts:
                k = x.get("id") or x.get("value")
                t = x.get("text") or x.get("label") or x.get("title") or ""
                if k:
                    out[str(k)] = str(t)
            return out

        letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"
        out: Dict[str, str] = {}
        for i, x in enumerate(opts):
            key = letters[i] if i < len(letters) else str(i + 1)
            out[key] = str(x)
        return out

    return None


def is_answer_correct(qtype: Any, correct: Any, student: Any, options: Any = None) -> bool:
    """
    Compare robuste:
    - accepte id ("A") OU label ("arbitrage")
    - accepte formats: "A", {value:"A"}, ["A","C"], {values:["A","C"]}
    """
    if student is None or correct is None:
        return False

    qt = qtype_to_literal(qtype)
    optmap = normalize_options(options) or {}

    def to_label(x: Any) -> Optional[str]:
        s = _norm_str(x)
        if s is None:
            return None
        return _norm_str(optmap.get(s, s))

    if qt == "TF":
        c = correct.get("value") if isinstance(correct, dict) else correct
        s = student.get("value") if isinstance(student, dict) else student
        cb = _as_bool(c)
        sb = _as_bool(s)
        return (cb is not None) and (sb is not None) and (cb == sb)

    if qt == "SINGLE":
        c_raw = correct.get("value") if isinstance(correct, dict) else correct
        s_raw = student.get("value") if isinstance(student, dict) else student

        c_id = _norm_str(c_raw)
        s_id = _norm_str(s_raw)
        if c_id is None or s_id is None:
            return False

        if c_id == s_id:
            return True

        c_lab = to_label(c_id)
        s_lab = to_label(s_id)
        if c_lab is None or s_lab is None:
            return False
        return c_lab.lower() == s_lab.lower()

    if qt == "MULTI":
        c_list = _norm_multi_list(correct)
        s_list = _norm_multi_list(student)
        if not c_list or not s_list:
            return False

        if set(c_list) == set(s_list):
            return True

        c_labels = {to_label(x).lower() for x in c_list if to_label(x)}
        s_labels = {to_label(x).lower() for x in s_list if to_label(x)}
        return c_labels == s_labels

    return False


def _load_attempt_questions(session: Session, attempt_id: int) -> List[AttemptQuestion]:
    return session.exec(
        select(AttemptQuestion)
        .where(AttemptQuestion.attempt_id == attempt_id)
        .order_by(AttemptQuestion.order_index)
    ).all()


def _load_answers_map(session: Session, attempt_question_ids: List[int]) -> Dict[int, StudentAnswer]:
    if not attempt_question_ids:
        return {}
    ans_rows = session.exec(
        select(StudentAnswer).where(StudentAnswer.attempt_question_id.in_(attempt_question_ids))
    ).all()
    return {a.attempt_question_id: a for a in ans_rows}


def _load_questions_map(session: Session, question_ids: List[int]) -> Dict[int, Question]:
    if not question_ids:
        return {}
    q_rows = session.exec(select(Question).where(Question.id.in_(question_ids))).all()
    return {q.id: q for q in q_rows}


def _attempt_payload(session: Session, attempt_id: int) -> StartAttemptOut:
    attempt = session.get(Attempt, attempt_id)
    if not attempt:
        raise HTTPException(status_code=404, detail={"code": "NOT_FOUND", "message": "Attempt not found"})

    aqs = _load_attempt_questions(session, attempt_id)
    aq_ids = [x.id for x in aqs]
    ans_map = _load_answers_map(session, aq_ids)

    q_ids = [aq.question_id for aq in aqs]
    q_map = _load_questions_map(session, q_ids)

    questions: List[StartOutQuestion] = []
    for aq in aqs:
        q = q_map.get(aq.question_id)
        if not q:
            continue

        sa = ans_map.get(aq.id)

        questions.append(
            StartOutQuestion(
                attempt_question_id=aq.id,
                order_index=aq.order_index,
                question_id=q.id,
                type=qtype_to_literal(q.type),
                statement=q.statement,
                options=normalize_options(q.options),
                image_url=q.image_url,
                student_answer=sa.answer if sa else None,
                part=getattr(q, "part", None),
            )
        )

    return StartAttemptOut(
        attempt_id=attempt.id,
        status=status_to_str(attempt.status),
        questions=questions,
    )


# -------------------------
# PUBLIC ENDPOINTS (NO AUTH)
# -------------------------

class LevelOut(BaseModel):
    id: int
    code: str
    name: str
    cycle: Optional[str] = None


class GroupOut(BaseModel):
    id: int
    level_id: int
    name: str
    code: str
    is_active: bool


@router.get("/public/levels", response_model=List[LevelOut])
def public_levels(session: Session = Depends(get_session)):
    levels = session.exec(select(Level).order_by(Level.id)).all()
    return [
        LevelOut(
            id=l.id,
            code=l.code,
            name=l.name,
            cycle=getattr(l, "cycle", None),
        )
        for l in levels
    ]


@router.get("/public/groups", response_model=List[GroupOut])
def public_groups(level_id: int = Query(..., ge=1), session: Session = Depends(get_session)):
    groups = session.exec(select(Group).where(Group.level_id == level_id).order_by(Group.id)).all()
    out: List[GroupOut] = []
    for g in groups:
        is_active = getattr(g, "is_active", True)
        if not is_active:
            continue
        out.append(
            GroupOut(
                id=g.id,
                level_id=g.level_id,
                name=g.name,
                code=g.code,
                is_active=is_active,
            )
        )
    return out


# -------------------------
# AUTHENTICATED ENDPOINTS
# -------------------------

class RegisterStudentIn(BaseModel):
    full_name: str
    email: EmailStr
    password: str
    group_id: int


class MeOut(BaseModel):
    id: int
    full_name: str
    email: str
    role: str
    group_id: Optional[int] = None


@router.post("/register", response_model=TokenOut)
def register_student(payload: RegisterStudentIn, session: Session = Depends(get_session)):
    exists = session.exec(select(User).where(User.email == payload.email)).first()
    if exists:
        raise HTTPException(status_code=400, detail={"code": "EMAIL_EXISTS", "message": "Email already used"})

    g = session.get(Group, payload.group_id)
    if not g or (hasattr(g, "is_active") and not g.is_active):
        raise HTTPException(status_code=400, detail={"code": "INVALID_GROUP", "message": "Invalid group"})

    user = User(
        full_name=payload.full_name,
        email=payload.email,
        password_hash=hash_password(payload.password),
        role=Role.STUDENT,
    )
    session.add(user)
    session.commit()
    session.refresh(user)

    sp = StudentProfile(user_id=user.id, group_id=payload.group_id)
    session.add(sp)
    session.commit()

    role_str = role_to_str(user.role)
    return TokenOut(
        access_token=create_access_token(user.id, role_str),
        refresh_token=create_refresh_token(user.id, role_str),
    )


@router.get("/me", response_model=MeOut)
def me(user: User = Depends(get_current_user), session: Session = Depends(get_session)):
    group_id = None
    if user.role == Role.STUDENT:
        sp = get_student_profile(session, user.id)
        group_id = sp.group_id if sp else None

    return MeOut(
        id=user.id,
        full_name=user.full_name,
        email=user.email,
        role=role_to_str(user.role),
        group_id=group_id,
    )


@router.get("/tests/available")
def available_tests(user: User = Depends(get_current_user), session: Session = Depends(get_session)):
    if user.role != Role.STUDENT:
        raise HTTPException(status_code=403, detail={"code": "FORBIDDEN", "message": "Student only"})

    sp = get_student_profile(session, user.id)
    if not sp:
        return []

    now = datetime.now(timezone.utc)

    tests = session.exec(
        select(Test)
        .join(TestGroup, TestGroup.test_id == Test.id)
        .where(TestGroup.group_id == sp.group_id, Test.is_active == True)  # noqa
        .distinct()
    ).all()

    out = []
    for t in tests:
        open_at = _to_aware_utc(t.open_at)
        close_at = _to_aware_utc(t.close_at)

        if open_at and now < open_at:
            continue
        if close_at and now > close_at:
            continue

        unit = session.get(Unit, t.unit_id)
        out.append({
            "id": t.id,
            "title": getattr(t, "title", "Test"),
            "unit_id": t.unit_id,
            "unit_title": unit.title if unit else "",
            "n_questions": t.n_questions,
            "open_at": t.open_at,
            "close_at": t.close_at,
            "is_active": t.is_active,
        })

    return out


@router.post("/tests/{test_id}/start", response_model=StartAttemptOut)
def start_test(test_id: int, user: User = Depends(get_current_user), session: Session = Depends(get_session)):
    if user.role != Role.STUDENT:
        raise HTTPException(status_code=403, detail={"code": "FORBIDDEN", "message": "Student only"})

    test = session.get(Test, test_id)
    if not test or not test.is_active:
        raise HTTPException(status_code=404, detail={"code": "NOT_FOUND", "message": "Test not found/active"})

    now = datetime.now(timezone.utc)
    open_at = _to_aware_utc(test.open_at)
    close_at = _to_aware_utc(test.close_at)

    if open_at and now < open_at:
        raise HTTPException(status_code=400, detail={"code": "NOT_OPEN", "message": "Test not open yet"})
    if close_at and now > close_at:
        raise HTTPException(status_code=400, detail={"code": "CLOSED", "message": "Test closed"})

    try:
        ensure_student_in_test_group(session, test_id, user.id)
    except PermissionError:
        raise HTTPException(status_code=403, detail={"code": "FORBIDDEN", "message": "Not in allowed group"})
    except ValueError:
        raise HTTPException(status_code=400, detail={"code": "INVALID", "message": "Student profile missing"})

    existing = load_existing_started_attempt(session, test_id, user.id)
    if existing:
        return _attempt_payload(session, existing.id)

    attempt, _aqs = create_frozen_attempt(session, test, user.id)
    return _attempt_payload(session, attempt.id)


@router.get("/attempts/{attempt_id}", response_model=StartAttemptOut)
def get_attempt(attempt_id: int, user: User = Depends(get_current_user), session: Session = Depends(get_session)):
    if user.role != Role.STUDENT:
        raise HTTPException(status_code=403, detail={"code": "FORBIDDEN", "message": "Student only"})

    attempt = session.get(Attempt, attempt_id)
    if not attempt or attempt.student_id != user.id:
        raise HTTPException(status_code=404, detail={"code": "NOT_FOUND", "message": "Attempt not found"})
    return _attempt_payload(session, attempt_id)


@router.post("/attempts/{attempt_id}/answer")
def save_answer(
    attempt_id: int,
    attempt_question_id: int,
    payload: AnswerIn,
    user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
):
    if user.role != Role.STUDENT:
        raise HTTPException(status_code=403, detail={"code": "FORBIDDEN", "message": "Student only"})

    attempt = session.get(Attempt, attempt_id)
    if not attempt or attempt.student_id != user.id:
        raise HTTPException(status_code=404, detail={"code": "NOT_FOUND", "message": "Attempt not found"})
    if not is_started(attempt.status):
        raise HTTPException(status_code=400, detail={"code": "INVALID", "message": "Attempt not STARTED"})

    aq = session.get(AttemptQuestion, attempt_question_id)
    if not aq or aq.attempt_id != attempt_id:
        raise HTTPException(status_code=400, detail={"code": "INVALID", "message": "Invalid attempt_question_id"})

    existing = session.exec(select(StudentAnswer).where(StudentAnswer.attempt_question_id == aq.id)).first()
    if existing:
        existing.answer = payload.answer
        session.add(existing)
    else:
        session.add(StudentAnswer(attempt_question_id=aq.id, answer=payload.answer))

    session.commit()
    return {"ok": True}


# -------------------------
# SUBMIT / REVIEW / HISTORY
# -------------------------

class ReviewItemOut(BaseModel):
    order_index: int
    question_id: int
    type: str
    statement: str
    options: Optional[Any] = None
    image_url: Optional[str] = None
    student_answer: Optional[Any] = None
    correct_answer: Any
    is_correct: Optional[bool] = None
    explanation: str = ""
    part: Optional[str] = None


class ReviewOut(BaseModel):
    attempt_id: int
    test_id: int
    status: str
    score: Optional[float] = None
    submitted_at: Optional[datetime] = None
    items: List[ReviewItemOut]


@router.post("/attempts/{attempt_id}/submit")
def submit_attempt(attempt_id: int, user: User = Depends(get_current_user), session: Session = Depends(get_session)):
    if user.role != Role.STUDENT:
        raise HTTPException(status_code=403, detail={"code": "FORBIDDEN", "message": "Student only"})

    attempt = session.get(Attempt, attempt_id)
    if not attempt or attempt.student_id != user.id:
        raise HTTPException(status_code=404, detail={"code": "NOT_FOUND", "message": "Attempt not found"})

    if is_submitted(attempt.status):
        return {"ok": True, "score": attempt.score}

    if not is_started(attempt.status):
        raise HTTPException(status_code=400, detail={"code": "INVALID", "message": "Attempt not STARTED"})

    aqs = _load_attempt_questions(session, attempt_id)
    if not aqs:
        raise HTTPException(status_code=400, detail={"code": "INVALID", "message": "No questions in attempt"})

    aq_ids = [x.id for x in aqs]
    ans_map = _load_answers_map(session, aq_ids)

    q_ids = [aq.question_id for aq in aqs]
    q_map = _load_questions_map(session, q_ids)

    correct_count = 0
    for aq in aqs:
        q = q_map.get(aq.question_id)
        if not q:
            continue

        a = ans_map.get(aq.id)
        student_json = a.answer if a else None

        ok = is_answer_correct(q.type, q.correct_answer, student_json, q.options)

        if a:
            a.is_correct = ok
            session.add(a)

        if ok:
            correct_count += 1

    total = len(aqs)
    score20 = round((correct_count / total) * 20.0, 2) if total > 0 else 0.0

    attempt.score = score20
    attempt.status = AttemptStatus.SUBMITTED
    attempt.submitted_at = datetime.now(timezone.utc)
    session.add(attempt)

    session.commit()
    return {"ok": True, "score": score20, "correct": correct_count, "total": total}


@router.get("/attempts/{attempt_id}/review", response_model=ReviewOut)
def review_attempt(attempt_id: int, user: User = Depends(get_current_user), session: Session = Depends(get_session)):
    if user.role != Role.STUDENT:
        raise HTTPException(status_code=403, detail={"code": "FORBIDDEN", "message": "Student only"})

    attempt = session.get(Attempt, attempt_id)
    if not attempt or attempt.student_id != user.id:
        raise HTTPException(status_code=404, detail={"code": "NOT_FOUND", "message": "Attempt not found"})

    aqs = _load_attempt_questions(session, attempt_id)
    aq_ids = [x.id for x in aqs]
    ans_map = _load_answers_map(session, aq_ids)

    q_ids = [aq.question_id for aq in aqs]
    q_map = _load_questions_map(session, q_ids)

    items: List[ReviewItemOut] = []
    correct_count = 0
    total = 0

    for aq in aqs:
        q = q_map.get(aq.question_id)
        if not q:
            continue

        a = ans_map.get(aq.id)
        student_json = a.answer if a else None

        ok = is_answer_correct(q.type, q.correct_answer, student_json, q.options)

        if a and a.is_correct != ok:
            a.is_correct = ok
            session.add(a)

        total += 1
        if ok:
            correct_count += 1

        items.append(
            ReviewItemOut(
                order_index=aq.order_index,
                question_id=q.id,
                type=qtype_to_literal(q.type),
                statement=q.statement,
                options=normalize_options(q.options),
                image_url=q.image_url,
                student_answer=student_json,
                correct_answer=q.correct_answer,
                is_correct=ok,
                explanation=q.explanation or "",
                part=getattr(q, "part", None),
            )
        )

    score20 = round((correct_count / total) * 20.0, 2) if total > 0 else 0.0

    if is_submitted(attempt.status):
        if attempt.score is None or attempt.score != score20:
            attempt.score = score20
            session.add(attempt)

    session.commit()

    return ReviewOut(
        attempt_id=attempt.id,
        test_id=attempt.test_id,
        status=status_to_str(attempt.status),
        score=attempt.score if attempt.score is not None else score20,
        submitted_at=attempt.submitted_at,
        items=items,
    )


@router.get("/attempts/{attempt_id}/result", response_model=ReviewOut)
def result_attempt(
    attempt_id: int,
    user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
):
    return review_attempt(attempt_id, user, session)


@router.get("/history")
def history(user: User = Depends(get_current_user), session: Session = Depends(get_session)):
    if user.role != Role.STUDENT:
        raise HTTPException(status_code=403, detail={"code": "FORBIDDEN", "message": "Student only"})

    attempts = session.exec(
        select(Attempt).where(Attempt.student_id == user.id).order_by(Attempt.started_at.desc())
    ).all()

    out = []
    for a in attempts:
        test = session.get(Test, a.test_id)
        unit = session.get(Unit, test.unit_id) if test else None
        out.append({
            "attempt_id": a.id,
            "test_id": a.test_id,
            "unit_id": test.unit_id if test else None,
            "unit_title": unit.title if unit else "",
            "status": status_to_str(a.status),
            "score": a.score,
            "started_at": a.started_at,
            "submitted_at": a.submitted_at,
        })
    return out
