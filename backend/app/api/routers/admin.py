from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from sqlmodel import Session, select
from typing import List, Optional
from ...models import TeacherAssignment

from ...db.session import get_session
from ...core.rbac import require_role
from ...models import (
    User,
    Level,
    Group,
    Subject,
    Unit,
    Question,
    Attempt,
    StudentProfile,
)

from ...schemas.school import (
    LevelIn, LevelOut,
    GroupIn, GroupOut,
    SubjectIn, SubjectOut,
    UnitIn, UnitOut,
)
from ...schemas.question import QuestionIn, QuestionOut

router = APIRouter(prefix="/admin", tags=["admin"])


@router.get("/me")
def admin_me(user: User = Depends(require_role(["ADMIN"]))):
    return {
        "id": user.id,
        "full_name": user.full_name,
        "email": user.email,
        "role": user.role,
        "group_id": None,
    }


# ---------- Levels ----------
@router.post("/levels", response_model=LevelOut)
def create_level(
    payload: LevelIn,
    session: Session = Depends(get_session),
    _: User = Depends(require_role(["ADMIN"])),
):
    m = Level(**payload.model_dump())
    session.add(m)
    session.commit()
    session.refresh(m)
    return LevelOut(**m.model_dump())


@router.get("/levels", response_model=List[LevelOut])
def list_levels(
    session: Session = Depends(get_session),
    _: User = Depends(require_role(["ADMIN"])),
):
    rows = session.exec(select(Level).order_by(Level.id)).all()
    return [LevelOut(**x.model_dump()) for x in rows]


@router.put("/levels/{level_id}", response_model=LevelOut)
def update_level(
    level_id: int,
    payload: LevelIn,
    session: Session = Depends(get_session),
    _: User = Depends(require_role(["ADMIN"])),
):
    m = session.get(Level, level_id)
    if not m:
        raise HTTPException(404, detail={"code": "NOT_FOUND", "message": "Level not found"})
    for k, v in payload.model_dump().items():
        setattr(m, k, v)
    session.add(m)
    session.commit()
    session.refresh(m)
    return LevelOut(**m.model_dump())


@router.delete("/levels/{level_id}")
def delete_level(
    level_id: int,
    session: Session = Depends(get_session),
    _: User = Depends(require_role(["ADMIN"])),
):
    m = session.get(Level, level_id)
    if not m:
        raise HTTPException(404, detail={"code": "NOT_FOUND", "message": "Level not found"})
    session.delete(m)
    session.commit()
    return {"ok": True}


# ---------- Groups ----------
@router.post("/groups", response_model=GroupOut)
def create_group(
    payload: GroupIn,
    session: Session = Depends(get_session),
    _: User = Depends(require_role(["ADMIN"])),
):
    m = Group(**payload.model_dump())
    session.add(m)
    session.commit()
    session.refresh(m)
    return GroupOut(**m.model_dump())


@router.get("/groups", response_model=List[GroupOut])
def list_groups(
    level_id: Optional[int] = None,
    session: Session = Depends(get_session),
    _: User = Depends(require_role(["ADMIN"])),
):
    q = select(Group)
    if level_id:
        q = q.where(Group.level_id == level_id)
    rows = session.exec(q.order_by(Group.id)).all()
    return [GroupOut(**x.model_dump()) for x in rows]


@router.put("/groups/{group_id}", response_model=GroupOut)
def update_group(
    group_id: int,
    payload: GroupIn,
    session: Session = Depends(get_session),
    _: User = Depends(require_role(["ADMIN"])),
):
    m = session.get(Group, group_id)
    if not m:
        raise HTTPException(404, detail={"code": "NOT_FOUND", "message": "Group not found"})
    for k, v in payload.model_dump().items():
        setattr(m, k, v)
    session.add(m)
    session.commit()
    session.refresh(m)
    return GroupOut(**m.model_dump())


@router.delete("/groups/{group_id}")
def delete_group(
    group_id: int,
    session: Session = Depends(get_session),
    _: User = Depends(require_role(["ADMIN"])),
):
    m = session.get(Group, group_id)
    if not m:
        raise HTTPException(404, detail={"code": "NOT_FOUND", "message": "Group not found"})
    session.delete(m)
    session.commit()
    return {"ok": True}


# ---------- Subjects ----------
@router.post("/subjects", response_model=SubjectOut)
def create_subject(
    payload: SubjectIn,
    session: Session = Depends(get_session),
    _: User = Depends(require_role(["ADMIN"])),
):
    m = Subject(**payload.model_dump())
    session.add(m)
    session.commit()
    session.refresh(m)
    return SubjectOut(**m.model_dump())


@router.get("/subjects", response_model=List[SubjectOut])
def list_subjects(
    session: Session = Depends(get_session),
    _: User = Depends(require_role(["ADMIN"])),
):
    rows = session.exec(select(Subject).order_by(Subject.id)).all()
    return [SubjectOut(**x.model_dump()) for x in rows]


@router.put("/subjects/{subject_id}", response_model=SubjectOut)
def update_subject(
    subject_id: int,
    payload: SubjectIn,
    session: Session = Depends(get_session),
    _: User = Depends(require_role(["ADMIN"])),
):
    m = session.get(Subject, subject_id)
    if not m:
        raise HTTPException(404, detail={"code": "NOT_FOUND", "message": "Subject not found"})
    m.name = payload.name
    session.add(m)
    session.commit()
    session.refresh(m)
    return SubjectOut(**m.model_dump())


@router.delete("/subjects/{subject_id}")
def delete_subject(
    subject_id: int,
    session: Session = Depends(get_session),
    _: User = Depends(require_role(["ADMIN"])),
):
    m = session.get(Subject, subject_id)
    if not m:
        raise HTTPException(404, detail={"code": "NOT_FOUND", "message": "Subject not found"})
    session.delete(m)
    session.commit()
    return {"ok": True}


# ---------- Units ----------
@router.post("/units", response_model=UnitOut)
def create_unit(
    payload: UnitIn,
    session: Session = Depends(get_session),
    _: User = Depends(require_role(["ADMIN"])),
):
    m = Unit(**payload.model_dump())
    session.add(m)
    session.commit()
    session.refresh(m)
    return UnitOut(**m.model_dump())


@router.get("/units", response_model=List[UnitOut])
def list_units(
    level_id: Optional[int] = None,
    subject_id: Optional[int] = None,
    session: Session = Depends(get_session),
    _: User = Depends(require_role(["ADMIN"])),
):
    q = select(Unit)
    if level_id:
        q = q.where(Unit.level_id == level_id)
    if subject_id:
        q = q.where(Unit.subject_id == subject_id)
    rows = session.exec(q.order_by(Unit.order_index)).all()
    return [UnitOut(**x.model_dump()) for x in rows]


@router.put("/units/{unit_id}", response_model=UnitOut)
def update_unit(
    unit_id: int,
    payload: UnitIn,
    session: Session = Depends(get_session),
    _: User = Depends(require_role(["ADMIN"])),
):
    m = session.get(Unit, unit_id)
    if not m:
        raise HTTPException(404, detail={"code": "NOT_FOUND", "message": "Unit not found"})
    for k, v in payload.model_dump().items():
        setattr(m, k, v)
    session.add(m)
    session.commit()
    session.refresh(m)
    return UnitOut(**m.model_dump())


@router.delete("/units/{unit_id}")
def delete_unit(
    unit_id: int,
    session: Session = Depends(get_session),
    _: User = Depends(require_role(["ADMIN"])),
):
    m = session.get(Unit, unit_id)
    if not m:
        raise HTTPException(404, detail={"code": "NOT_FOUND", "message": "Unit not found"})
    session.delete(m)
    session.commit()
    return {"ok": True}


# ---------- Questions ----------
@router.post("/questions", response_model=QuestionOut)
def create_question(
    payload: QuestionIn,
    session: Session = Depends(get_session),
    _: User = Depends(require_role(["ADMIN"])),
):
    m = Question(**payload.model_dump())
    session.add(m)
    session.commit()
    session.refresh(m)
    return QuestionOut(**m.model_dump())


@router.get("/questions", response_model=List[QuestionOut])
def list_questions(
    unit_id: Optional[int] = None,
    q: Optional[str] = None,
    session: Session = Depends(get_session),
    _: User = Depends(require_role(["ADMIN"])),
):
    stmt = select(Question)
    if unit_id:
        stmt = stmt.where(Question.unit_id == unit_id)
    if q:
        stmt = stmt.where(Question.statement.ilike(f"%{q}%"))
    stmt = stmt.order_by(Question.id.desc()).limit(200)
    rows = session.exec(stmt).all()
    return [QuestionOut(**x.model_dump()) for x in rows]


@router.put("/questions/{question_id}", response_model=QuestionOut)
def update_question(
    question_id: int,
    payload: QuestionIn,
    session: Session = Depends(get_session),
    _: User = Depends(require_role(["ADMIN"])),
):
    m = session.get(Question, question_id)
    if not m:
        raise HTTPException(404, detail={"code": "NOT_FOUND", "message": "Question not found"})
    for k, v in payload.model_dump().items():
        setattr(m, k, v)
    session.add(m)
    session.commit()
    session.refresh(m)
    return QuestionOut(**m.model_dump())


@router.delete("/questions/{question_id}")
def delete_question(
    question_id: int,
    session: Session = Depends(get_session),
    _: User = Depends(require_role(["ADMIN"])),
):
    m = session.get(Question, question_id)
    if not m:
        raise HTTPException(404, detail={"code": "NOT_FOUND", "message": "Question not found"})
    # garder l'historique stable
    m.is_active = False
    session.add(m)
    session.commit()
    return {"ok": True}


# ---------- Users (avec group_name) ----------
@router.get("/users")
def list_users(
    role: Optional[str] = None,
    session: Session = Depends(get_session),
    _: User = Depends(require_role(["ADMIN"])),
):
    stmt = select(User)
    if role:
        stmt = stmt.where(User.role == role)

    users = session.exec(stmt.order_by(User.id.desc()).limit(500)).all()

    user_ids = [u.id for u in users]
    sps = []
    if user_ids:
        sps = session.exec(select(StudentProfile).where(StudentProfile.user_id.in_(user_ids))).all()
    sp_map = {sp.user_id: sp for sp in sps}

    group_ids = list({sp.group_id for sp in sps if sp.group_id})
    groups = []
    if group_ids:
        groups = session.exec(select(Group).where(Group.id.in_(group_ids))).all()
    gmap = {g.id: g for g in groups}

    out = []
    for u in users:
        sp = sp_map.get(u.id)
        gid = sp.group_id if sp else None
        g = gmap.get(gid) if gid else None

        out.append({
            "id": u.id,
            "full_name": u.full_name,
            "email": u.email,
            "role": u.role,
            "is_active": u.is_active,
            "group_id": gid,
            "group_name": g.name if g else None,
        })
    return out


@router.put("/users/{user_id}/active")
def set_active(
    user_id: int,
    is_active: bool,
    session: Session = Depends(get_session),
    _: User = Depends(require_role(["ADMIN"])),
):
    u = session.get(User, user_id)
    if not u:
        raise HTTPException(404, detail={"code": "NOT_FOUND", "message": "User not found"})
    u.is_active = is_active
    session.add(u)
    session.commit()
    return {"ok": True}


# ---------- Analytics ----------
@router.get("/analytics")
def analytics(
    session: Session = Depends(get_session),
    _: User = Depends(require_role(["ADMIN"])),
):
    attempts = session.exec(select(Attempt)).all()
    submitted = [a for a in attempts if str(a.status) == "SUBMITTED" or "SUBMITTED" in str(a.status)]
    avg = round(sum([(a.score or 0) for a in submitted]) / max(len(submitted), 1), 2)

    return {
        "kpis": {
            "attempts_total": len(attempts),
            "attempts_submitted": len(submitted),
            "avg_score": avg,
        },
        "series": {
            "scores": [{"name": f"A#{a.id}", "score": a.score or 0} for a in submitted[:50]],
        },
    }
@router.get("/teacher-assignments")
def list_teacher_assignments(
    teacher_id: Optional[int] = None,
    session: Session = Depends(get_session),
    _: User = Depends(require_role(["ADMIN"]))
):
    stmt = select(TeacherAssignment).where(TeacherAssignment.is_active == True)
    if teacher_id:
        stmt = stmt.where(TeacherAssignment.teacher_id == teacher_id)
    rows = session.exec(stmt.order_by(TeacherAssignment.id.desc())).all()
    return [r.model_dump() for r in rows]


@router.post("/teacher-assignments")
def create_teacher_assignment(
    payload: dict,
    session: Session = Depends(get_session),
    _: User = Depends(require_role(["ADMIN"]))
):
    # payload attendu:
    # { teacher_id, level_id, subject_id, group_id? }
    m = TeacherAssignment(
        teacher_id=payload["teacher_id"],
        level_id=payload["level_id"],
        subject_id=payload["subject_id"],
        group_id=payload.get("group_id"),
        is_active=True,
    )
    session.add(m)
    session.commit()
    session.refresh(m)
    return m.model_dump()


@router.delete("/teacher-assignments/{assignment_id}")
def delete_teacher_assignment(
    assignment_id: int,
    session: Session = Depends(get_session),
    _: User = Depends(require_role(["ADMIN"]))
):
    m = session.get(TeacherAssignment, assignment_id)
    if not m:
        raise HTTPException(404, detail={"code": "NOT_FOUND", "message": "Assignment not found"})
    m.is_active = False
    session.add(m)
    session.commit()
    return {"ok": True}
