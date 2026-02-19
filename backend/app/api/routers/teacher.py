# backend/app/api/routers/teacher.py
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from sqlmodel import Session, select
from typing import List, Optional, Any, Dict

from ...db.session import get_session
from ...models import (
    User,
    StudentProfile,
    TeacherAssignment,
    Test,
    TestGroup,
    Attempt,
    AttemptQuestion,
    StudentAnswer,
    Question,
    Unit,
    Group,
    Level,
    Subject,
)
from ...schemas.test import CreateTestIn, TestOut
from ...schemas.attempt import AttemptReviewOut, AttemptOut, ReviewItem
from ...core.rbac import require_role

router = APIRouter(prefix="/teacher", tags=["teacher"])


# -------------------- Helpers --------------------
def _is_admin(user: User) -> bool:
    return str(user.role) == "ADMIN" or str(user.role).endswith(".ADMIN")


def _role_str(v: Any) -> str:
    s = v.value if hasattr(v, "value") else str(v)
    s = str(s).strip()
    if "." in s:
        s = s.split(".")[-1]
    return s


def _status_str(v: Any) -> str:
    s = v.value if hasattr(v, "value") else str(v)
    s = str(s).strip()
    if "." in s:
        s = s.split(".")[-1]
    return s


def _qtype_to_literal(v: Any) -> str:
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


# -------------------- ME --------------------
@router.get("/me")
def me(user: User = Depends(require_role(["TEACHER", "ADMIN"]))):
    return {
        "id": user.id,
        "full_name": user.full_name,
        "email": user.email,
        "role": _role_str(user.role),
        "group_id": None,
    }


# -------------------- (Optionnel) Catalog global --------------------
@router.get("/levels")
def list_levels(
    session: Session = Depends(get_session),
    _: User = Depends(require_role(["TEACHER", "ADMIN"])),
):
    rows = session.exec(select(Level).order_by(Level.id)).all()
    return [x.model_dump() for x in rows]


@router.get("/subjects")
def list_subjects(
    session: Session = Depends(get_session),
    _: User = Depends(require_role(["TEACHER", "ADMIN"])),
):
    rows = session.exec(select(Subject).order_by(Subject.id)).all()
    return [x.model_dump() for x in rows]


@router.get("/units")
def list_units(
    level_id: Optional[int] = None,
    subject_id: Optional[int] = None,
    session: Session = Depends(get_session),
    _: User = Depends(require_role(["TEACHER", "ADMIN"])),
):
    q = select(Unit)
    if level_id:
        q = q.where(Unit.level_id == level_id)
    if subject_id:
        q = q.where(Unit.subject_id == subject_id)
    rows = session.exec(q.order_by(Unit.order_index)).all()
    return [x.model_dump() for x in rows]


@router.get("/groups")
def list_groups(
    level_id: Optional[int] = None,
    session: Session = Depends(get_session),
    _: User = Depends(require_role(["TEACHER", "ADMIN"])),
):
    q = select(Group)
    if level_id:
        q = q.where(Group.level_id == level_id)
    rows = session.exec(q.order_by(Group.id)).all()
    return [x.model_dump() for x in rows]


# -------------------- My (filtré par affectations prof) --------------------
@router.get("/my/levels")
def my_levels(
    session: Session = Depends(get_session),
    user: User = Depends(require_role(["TEACHER", "ADMIN"])),
):
    if _is_admin(user):
        rows = session.exec(select(Level).order_by(Level.id)).all()
        return [x.model_dump() for x in rows]

    ids = session.exec(
        select(TeacherAssignment.level_id).where(
            TeacherAssignment.teacher_id == user.id,
            TeacherAssignment.is_active == True,  # noqa
        )
    ).all()
    ids = sorted(set(ids))
    if not ids:
        return []
    rows = session.exec(select(Level).where(Level.id.in_(ids)).order_by(Level.id)).all()
    return [x.model_dump() for x in rows]


@router.get("/my/subjects")
def my_subjects(
    level_id: Optional[int] = None,
    session: Session = Depends(get_session),
    user: User = Depends(require_role(["TEACHER", "ADMIN"])),
):
    if _is_admin(user):
        rows = session.exec(select(Subject).order_by(Subject.id)).all()
        return [x.model_dump() for x in rows]

    stmt = select(TeacherAssignment.subject_id).where(
        TeacherAssignment.teacher_id == user.id,
        TeacherAssignment.is_active == True,  # noqa
    )
    if level_id:
        stmt = stmt.where(TeacherAssignment.level_id == level_id)

    ids = session.exec(stmt).all()
    ids = sorted(set(ids))
    if not ids:
        return []
    rows = session.exec(select(Subject).where(Subject.id.in_(ids)).order_by(Subject.id)).all()
    return [x.model_dump() for x in rows]


@router.get("/my/groups")
def my_groups(
    level_id: int,
    subject_id: int,
    session: Session = Depends(get_session),
    user: User = Depends(require_role(["TEACHER", "ADMIN"])),
):
    if _is_admin(user):
        rows = session.exec(select(Group).where(Group.level_id == level_id).order_by(Group.id)).all()
        return [x.model_dump() for x in rows]

    assigns = session.exec(
        select(TeacherAssignment).where(
            TeacherAssignment.teacher_id == user.id,
            TeacherAssignment.level_id == level_id,
            TeacherAssignment.subject_id == subject_id,
            TeacherAssignment.is_active == True,  # noqa
        )
    ).all()

    if not assigns:
        return []

    if any(a.group_id is None for a in assigns):
        rows = session.exec(select(Group).where(Group.level_id == level_id).order_by(Group.id)).all()
        return [x.model_dump() for x in rows]

    gids = sorted({a.group_id for a in assigns if a.group_id is not None})
    if not gids:
        return []
    rows = session.exec(select(Group).where(Group.id.in_(gids)).order_by(Group.id)).all()
    return [x.model_dump() for x in rows]


@router.get("/my/units")
def my_units(
    level_id: int,
    subject_id: int,
    session: Session = Depends(get_session),
    user: User = Depends(require_role(["TEACHER", "ADMIN"])),
):
    if _is_admin(user):
        rows = session.exec(
            select(Unit)
            .where(Unit.level_id == level_id, Unit.subject_id == subject_id)
            .order_by(Unit.order_index)
        ).all()
        return [x.model_dump() for x in rows]

    ok = session.exec(
        select(TeacherAssignment.id).where(
            TeacherAssignment.teacher_id == user.id,
            TeacherAssignment.level_id == level_id,
            TeacherAssignment.subject_id == subject_id,
            TeacherAssignment.is_active == True,  # noqa
        )
    ).first()

    if not ok:
        return []

    rows = session.exec(
        select(Unit)
        .where(Unit.level_id == level_id, Unit.subject_id == subject_id)
        .order_by(Unit.order_index)
    ).all()
    return [x.model_dump() for x in rows]


# -------------------- TESTS --------------------
@router.post("/tests", response_model=TestOut)
def create_test(
    payload: CreateTestIn,
    session: Session = Depends(get_session),
    user: User = Depends(require_role(["TEACHER", "ADMIN"])),
):
    unit = session.get(Unit, payload.unit_id)
    if not unit:
        raise HTTPException(status_code=404, detail={"code": "NOT_FOUND", "message": "Unit not found"})

    # 1) Vérifier cohérence groupes <-> niveau de l'unité
    for gid in payload.group_ids:
        g = session.get(Group, gid)
        if not g or g.level_id != unit.level_id:
            raise HTTPException(
                status_code=400,
                detail={"code": "BAD_REQUEST", "message": "Group not in same level as unit"},
            )

    # 2) Vérifier droits prof (sauf admin)
    if not _is_admin(user):
        assigns = session.exec(
            select(TeacherAssignment).where(
                TeacherAssignment.teacher_id == user.id,
                TeacherAssignment.level_id == unit.level_id,
                TeacherAssignment.subject_id == unit.subject_id,
                TeacherAssignment.is_active == True,  # noqa
            )
        ).all()

        if not assigns:
            raise HTTPException(
                status_code=403,
                detail={"code": "FORBIDDEN", "message": "Not assigned to this level/subject"},
            )

        if not any(a.group_id is None for a in assigns):
            allowed_groups = {a.group_id for a in assigns if a.group_id is not None}
            if not set(payload.group_ids).issubset(allowed_groups):
                raise HTTPException(
                    status_code=403,
                    detail={"code": "FORBIDDEN", "message": "Not assigned to these groups"},
                )

    # ✅ IMPORTANT: création du test (hors du bloc)
    t = Test(
        title=payload.title,  # ✅ NEW
        teacher_id=user.id,
        unit_id=payload.unit_id,
        n_questions=payload.n_questions,
        open_at=payload.open_at,
        close_at=payload.close_at,
        is_active=payload.is_active,
    )
    session.add(t)
    session.commit()
    session.refresh(t)

    for gid in payload.group_ids:
        session.add(TestGroup(test_id=t.id, group_id=gid))
    session.commit()

    return TestOut(
        id=t.id,
        title=getattr(t, "title", "Test"),
        teacher_id=t.teacher_id,
        unit_id=t.unit_id,
        n_questions=t.n_questions,
        open_at=t.open_at,
        close_at=t.close_at,
        is_active=t.is_active,
        created_at=t.created_at,
        group_ids=list(payload.group_ids),
    )


@router.get("/tests", response_model=List[TestOut])
def list_tests(
    session: Session = Depends(get_session),
    user: User = Depends(require_role(["TEACHER", "ADMIN"])),
):
    q = select(Test).order_by(Test.created_at.desc())
    if not _is_admin(user):
        q = q.where(Test.teacher_id == user.id)

    tests = session.exec(q).all()

    # ✅ optimisation: récupérer tous les group_ids en 1 fois
    test_ids = [t.id for t in tests if t.id is not None]
    tg_rows = []
    if test_ids:
        tg_rows = session.exec(select(TestGroup).where(TestGroup.test_id.in_(test_ids))).all()

    group_map: Dict[int, List[int]] = {}
    for tg in tg_rows:
        group_map.setdefault(tg.test_id, []).append(tg.group_id)

    out: List[TestOut] = []
    for t in tests:
        out.append(
            TestOut(
                id=t.id,
                title=getattr(t, "title", "Test"),
                teacher_id=t.teacher_id,
                unit_id=t.unit_id,
                n_questions=t.n_questions,
                open_at=t.open_at,
                close_at=t.close_at,
                is_active=t.is_active,
                created_at=t.created_at,
                group_ids=group_map.get(t.id, []),
            )
        )
    return out


@router.get("/tests/{test_id}", response_model=TestOut)
def get_test(
    test_id: int,
    session: Session = Depends(get_session),
    user: User = Depends(require_role(["TEACHER", "ADMIN"])),
):
    t = session.get(Test, test_id)
    if not t:
        raise HTTPException(status_code=404, detail={"code": "NOT_FOUND", "message": "Test not found"})

    if not _is_admin(user) and t.teacher_id != user.id:
        raise HTTPException(status_code=403, detail={"code": "FORBIDDEN", "message": "Not your test"})

    gids = session.exec(select(TestGroup.group_id).where(TestGroup.test_id == t.id)).all()
    return TestOut(
        id=t.id,
        title=getattr(t, "title", "Test"),
        teacher_id=t.teacher_id,
        unit_id=t.unit_id,
        n_questions=t.n_questions,
        open_at=t.open_at,
        close_at=t.close_at,
        is_active=t.is_active,
        created_at=t.created_at,
        group_ids=list(gids),
    )


# ✅ IMPORTANT: tableau complet (élèves + attempts + absents)
@router.get("/tests/{test_id}/attempts")
def test_attempts(
    test_id: int,
    session: Session = Depends(get_session),
    user: User = Depends(require_role(["TEACHER", "ADMIN"])),
):
    test = session.get(Test, test_id)
    if not test:
        raise HTTPException(status_code=404, detail={"code": "NOT_FOUND", "message": "Test not found"})

    if not _is_admin(user) and test.teacher_id != user.id:
        raise HTTPException(status_code=403, detail={"code": "FORBIDDEN", "message": "Not your test"})

    group_ids = session.exec(select(TestGroup.group_id).where(TestGroup.test_id == test_id)).all()
    group_ids = list(group_ids)
    if not group_ids:
        return []

    sps = session.exec(select(StudentProfile).where(StudentProfile.group_id.in_(group_ids))).all()
    student_ids = [sp.user_id for sp in sps]

    groups = session.exec(select(Group).where(Group.id.in_(group_ids))).all()
    group_map = {g.id: g for g in groups}

    users = []
    if student_ids:
        users = session.exec(select(User).where(User.id.in_(student_ids))).all()
    user_map = {u.id: u for u in users}

    sp_group = {sp.user_id: sp.group_id for sp in sps}

    attempts = session.exec(select(Attempt).where(Attempt.test_id == test_id)).all()
    att_map = {a.student_id: a for a in attempts}

    out = []
    for sid in student_ids:
        u = user_map.get(sid)
        gid = sp_group.get(sid)
        g = group_map.get(gid) if gid else None

        a = att_map.get(sid)
        if a:
            out.append({
                "attempt_id": a.id,
                "test_id": a.test_id,
                "student_id": sid,
                "student_name": u.full_name if u else f"Student #{sid}",
                "student_email": u.email if u else "",
                "group_id": gid,
                "group_name": (g.name if g else ""),
                "status": _status_str(a.status),
                "score": a.score,
                "started_at": a.started_at,
                "submitted_at": a.submitted_at,
            })
        else:
            out.append({
                "attempt_id": None,
                "test_id": test_id,
                "student_id": sid,
                "student_name": u.full_name if u else f"Student #{sid}",
                "student_email": u.email if u else "",
                "group_id": gid,
                "group_name": (g.name if g else ""),
                "status": "NOT_STARTED",
                "score": None,
                "started_at": None,
                "submitted_at": None,
            })

    def rank(st: str) -> int:
        s = str(st).upper()
        if s == "SUBMITTED":
            return 0
        if s == "STARTED":
            return 1
        return 2

    out.sort(key=lambda x: (rank(x["status"]), x["student_name"]))
    return out


# -------------------- ATTEMPT DETAIL --------------------
@router.get("/attempts/{attempt_id}", response_model=AttemptReviewOut)
def attempt_detail(
    attempt_id: int,
    session: Session = Depends(get_session),
    user: User = Depends(require_role(["TEACHER", "ADMIN"])),
):
    attempt = session.get(Attempt, attempt_id)
    if not attempt:
        raise HTTPException(status_code=404, detail={"code": "NOT_FOUND", "message": "Attempt not found"})

    test = session.get(Test, attempt.test_id)
    if not test:
        raise HTTPException(status_code=404, detail={"code": "NOT_FOUND", "message": "Test not found"})

    if not _is_admin(user) and test.teacher_id != user.id:
        raise HTTPException(status_code=403, detail={"code": "FORBIDDEN", "message": "Not your test"})

    aqs = session.exec(
        select(AttemptQuestion)
        .where(AttemptQuestion.attempt_id == attempt_id)
        .order_by(AttemptQuestion.order_index)
    ).all()

    aq_ids = [x.id for x in aqs]
    answers = []
    if aq_ids:
        answers = session.exec(
            select(StudentAnswer).where(StudentAnswer.attempt_question_id.in_(aq_ids))
        ).all()
    ans_map = {a.attempt_question_id: a for a in answers}

    # ✅ perf: batch load questions
    q_ids = [aq.question_id for aq in aqs]
    q_map: Dict[int, Question] = {}
    if q_ids:
        q_rows = session.exec(select(Question).where(Question.id.in_(q_ids))).all()
        q_map = {q.id: q for q in q_rows}

    items: List[ReviewItem] = []
    for aq in aqs:
        q = q_map.get(aq.question_id)
        if not q:
            continue
        a = ans_map.get(aq.id)

        items.append(
            ReviewItem(
                order_index=aq.order_index,
                question_id=q.id,
                type=_qtype_to_literal(q.type),  # ✅ normalize
                statement=q.statement,
                options=q.options,
                image_url=q.image_url,
                student_answer=a.answer if a else None,
                correct_answer=q.correct_answer,
                is_correct=a.is_correct if a else None,
                explanation=q.explanation or "",
                part=getattr(q, "part", None),  # ✅ include part if schema supports it
            )
        )

    out_attempt = AttemptOut(
        id=attempt.id,
        test_id=attempt.test_id,
        student_id=attempt.student_id,
        status=_status_str(attempt.status),
        score=attempt.score,
        started_at=attempt.started_at,
        submitted_at=attempt.submitted_at,
    )

    return AttemptReviewOut(attempt=out_attempt, items=items)


@router.get("/attempts/{attempt_id}/detail", response_model=AttemptReviewOut)
def attempt_detail_alias(
    attempt_id: int,
    session: Session = Depends(get_session),
    user: User = Depends(require_role(["TEACHER", "ADMIN"])),
):
    return attempt_detail(attempt_id, session, user)
