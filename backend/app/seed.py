from sqlmodel import Session, select
from .db.engine import engine
from .models import (
    User, Role, TeacherProfile, StudentProfile,
    Level, Group, Subject, Unit, Question, Test, TestGroup
)
from .core.security import hash_password

def run_seed():
    with Session(engine) as session:
        # Admin
        if not session.exec(select(User).where(User.email == "admin@demo.com")).first():
            admin = User(full_name="Admin Demo", email="admin@demo.com", password_hash=hash_password("admin123"), role=Role.ADMIN)
            session.add(admin)

        # Teacher
        teacher = session.exec(select(User).where(User.email == "teacher@demo.com")).first()
        if not teacher:
            teacher = User(full_name="Teacher Demo", email="teacher@demo.com", password_hash=hash_password("teacher123"), role=Role.TEACHER)
            session.add(teacher)
            session.commit()
            session.refresh(teacher)
            session.add(TeacherProfile(user_id=teacher.id))

        # Level + group + subject + unit
        session.commit()
        lvl = session.exec(select(Level).where(Level.code == "6AC")).first()
        if not lvl:
            lvl = Level(code="6AC", name="6ème Année Collège", cycle="College")
            session.add(lvl); session.commit(); session.refresh(lvl)

        g1 = session.exec(select(Group).where(Group.code == "G1", Group.level_id == lvl.id)).first()
        if not g1:
            g1 = Group(level_id=lvl.id, name="Groupe 1", code="G1", is_active=True)
            session.add(g1); session.commit(); session.refresh(g1)

        subj = session.exec(select(Subject).where(Subject.name == "Français")).first()
        if not subj:
            subj = Subject(name="Français")
            session.add(subj); session.commit(); session.refresh(subj)

        unit = session.exec(select(Unit).where(Unit.title == "Unité 3", Unit.level_id == lvl.id, Unit.subject_id == subj.id)).first()
        if not unit:
            unit = Unit(level_id=lvl.id, subject_id=subj.id, title="Unité 3", order_index=3)
            session.add(unit); session.commit(); session.refresh(unit)

        # Student
        stud = session.exec(select(User).where(User.email == "student@demo.com")).first()
        if not stud:
            stud = User(full_name="Student Demo", email="student@demo.com", password_hash=hash_password("student123"), role=Role.STUDENT)
            session.add(stud); session.commit(); session.refresh(stud)
            session.add(StudentProfile(user_id=stud.id, group_id=g1.id))
            session.commit()

        # Questions (min 20)
        existing_q = session.exec(select(Question).where(Question.unit_id == unit.id)).all()
        if len(existing_q) < 25:
            for i in range(1, 26):
                q = Question(
                    unit_id=unit.id,
                    type="SINGLE" if i % 3 else "TF",
                    statement=f"Question {i} - Exemple unité 3",
                    options={"choices": ["A", "B", "C", "D"]} if i % 3 else None,
                    correct_answer={"value": "A"} if i % 3 else {"value": True},
                    explanation="Explication démo.",
                    image_url=None,
                    is_active=True,
                )
                session.add(q)
            session.commit()

        # Test
        test = session.exec(select(Test).where(Test.unit_id == unit.id, Test.teacher_id == teacher.id)).first()
        if not test:
            test = Test(teacher_id=teacher.id, unit_id=unit.id, n_questions=20, is_active=True)
            session.add(test); session.commit(); session.refresh(test)
            session.add(TestGroup(test_id=test.id, group_id=g1.id))
            session.commit()

        print("✅ Seed done:")
        print("ADMIN   admin@demo.com   admin123")
        print("TEACHER teacher@demo.com teacher123")
        print("STUDENT student@demo.com student123")

if __name__ == "__main__":
    run_seed()
