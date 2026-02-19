from sqlmodel import Session, select
from .db.engine import engine
from .models import Level, Subject, Unit, Question

FRENCH_PARTS = ["Conjugaison", "Vocabulaire", "Grammaire", "Orthographe"]
AR_PARTS = ["الإملاء", "التراكيب", "الصرف والتحويل"]

def q_single(unit_id: int, part: str, idx: int) -> Question:
    return Question(
        unit_id=unit_id,
        type="SINGLE",
        statement=f"[{part}] Question QCM {idx}",
        options={"choices": ["A", "B", "C", "D"]},
        correct_answer={"value": "A"},
        explanation=f"Justification: la bonne réponse est A (démo {idx}).",
        part=part,
        is_active=True,
        image_url=None,
    )

def q_multi(unit_id: int, part: str, idx: int) -> Question:
    return Question(
        unit_id=unit_id,
        type="MULTI",
        statement=f"[{part}] Question Choix multiple {idx}",
        options={"choices": ["A", "B", "C", "D"]},
        correct_answer={"values": ["A", "C"]},
        explanation=f"Justification: réponses A et C (démo {idx}).",
        part=part,
        is_active=True,
        image_url=None,
    )

def seed_french_20(session: Session, unit: Unit):
    # 20 questions: 4 parties * 5
    existing = session.exec(select(Question).where(Question.unit_id == unit.id)).all()
    if len(existing) >= 20:
        print("✅ Français: déjà >=20 questions, skip.")
        return

    for part in FRENCH_PARTS:
        # 3 QCM + 2 MULTI (5 total)
        session.add(q_single(unit.id, part, 1))
        session.add(q_single(unit.id, part, 2))
        session.add(q_single(unit.id, part, 3))
        session.add(q_multi(unit.id, part, 4))
        session.add(q_multi(unit.id, part, 5))

    session.commit()
    print(f"✅ Français: 20 questions ajoutées -> unit_id={unit.id} ({unit.title})")

def seed_arabic_20(session: Session, unit: Unit):
    # Exemple répartition 7/7/6 = 20
    existing = session.exec(select(Question).where(Question.unit_id == unit.id)).all()
    if len(existing) >= 20:
        print("✅ Arabe: déjà >=20 questions, skip.")
        return

    plan = [
        ("الإملاء", 7),
        ("التراكيب", 7),
        ("الصرف والتحويل", 6),
    ]

    for part, n in plan:
        for i in range(1, n + 1):
            # alternance SINGLE / MULTI
            if i % 3 == 0:
                session.add(q_multi(unit.id, part, i))
            else:
                session.add(q_single(unit.id, part, i))

    session.commit()
    print(f"✅ Arabe: 20 questions ajoutées -> unit_id={unit.id} ({unit.title})")

def run_seed_questions():
    level_code = "5AP"
    subject_name = "Français"
    unit_order = 1  # Chapitre 1

    with Session(engine) as session:
        lvl = session.exec(select(Level).where(Level.code == level_code)).first()
        if not lvl:
            raise RuntimeError(f"Level {level_code} introuvable.")

        subj = session.exec(select(Subject).where(Subject.name == subject_name)).first()
        if not subj:
            raise RuntimeError(f"Subject {subject_name} introuvable.")

        unit = session.exec(
            select(Unit).where(Unit.level_id == lvl.id, Unit.subject_id == subj.id, Unit.order_index == unit_order)
        ).first()
        if not unit:
            raise RuntimeError(f"Unit introuvable: {level_code}/{subject_name}/order_index={unit_order}")

        if subject_name == "Français":
            seed_french_20(session, unit)
        elif subject_name == "Arabe":
            seed_arabic_20(session, unit)
        else:
            # Seed simple (20 QCM) pour matières normales
            existing = session.exec(select(Question).where(Question.unit_id == unit.id)).all()
            if len(existing) >= 20:
                print("✅ Déjà >=20 questions, skip.")
                return
            for i in range(1, 21):
                session.add(q_single(unit.id, part=None, idx=i))
            session.commit()
            print(f"✅ {subject_name}: 20 questions ajoutées -> unit_id={unit.id} ({unit.title})")

if __name__ == "__main__":
    run_seed_questions()
