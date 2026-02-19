from sqlmodel import Session, select
from .db.engine import engine
from .models import User, Role, TeacherProfile, TeacherAssignment, Level, Subject
from .core.security import hash_password

DEFAULT_TEACHER_PASSWORD = "teacher123"
EMAIL_DOMAIN = "gmail.com"   # <-- tu peux changer ici

def normalize(s: str) -> str:
    rep = (
        s.replace(" ", "")
         .replace("è","e").replace("é","e").replace("ê","e")
         .replace("à","a").replace("â","a")
         .replace("î","i").replace("ï","i")
         .replace("ô","o")
         .replace("ù","u").replace("û","u")
         .replace("ç","c")
    )
    return rep.lower()

def run_seed_teachers():
    with Session(engine) as session:
        levels = session.exec(select(Level).order_by(Level.id)).all()
        subjects = session.exec(select(Subject).order_by(Subject.id)).all()

        if not levels or not subjects:
            raise RuntimeError("levels/subjects are empty. Run seed_structure first.")

        created_users = 0
        created_assignments = 0

        for lvl in levels:
            for subj in subjects:
                email = f"teacher-{normalize(lvl.code)}-{normalize(subj.name)}@{EMAIL_DOMAIN}"
                full_name = f"Prof {subj.name} {lvl.code}"

                teacher = session.exec(select(User).where(User.email == email)).first()
                if not teacher:
                    teacher = User(
                        full_name=full_name,
                        email=email,
                        password_hash=hash_password(DEFAULT_TEACHER_PASSWORD),
                        role=Role.TEACHER,
                        is_active=True,
                    )
                    session.add(teacher)
                    session.commit()
                    session.refresh(teacher)

                    session.add(TeacherProfile(user_id=teacher.id))
                    session.commit()
                    created_users += 1

                # assignment: group_id = NULL => prof pour tous les groupes A–E du niveau
                existing = session.exec(
                    select(TeacherAssignment).where(
                        TeacherAssignment.teacher_id == teacher.id,
                        TeacherAssignment.level_id == lvl.id,
                        TeacherAssignment.subject_id == subj.id,
                        TeacherAssignment.group_id.is_(None),
                    )
                ).first()

                if not existing:
                    ta = TeacherAssignment(
                        teacher_id=teacher.id,
                        level_id=lvl.id,
                        subject_id=subj.id,
                        group_id=None,
                        is_active=True,
                    )
                    session.add(ta)
                    session.commit()
                    created_assignments += 1

        print("✅ Seed teachers done")
        print(f"Users created: {created_users}")
        print(f"Assignments created: {created_assignments}")
        print(f"Default password: {DEFAULT_TEACHER_PASSWORD}")

if __name__ == "__main__":
    run_seed_teachers()
