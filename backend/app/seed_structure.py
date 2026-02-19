from sqlmodel import Session, select
from .db.engine import engine
from .models import Level, Group, Subject, Unit

LEVELS = [
    ("5AP", "5ème Année Primaire", "Primaire"),
    ("6AP", "6ème Année Primaire", "Primaire"),
    ("1AC", "1ère Année Collège", "College"),
    ("2AC", "2ème Année Collège", "College"),
    ("3AC", "3ème Année Collège", "College"),
    ("TC", "Tronc Commun", "Lycee"),
    ("1BAC", "1ère Année Bac", "Lycee"),
    ("2BAC", "2ème Année Bac", "Lycee"),
]

GROUP_CODES = ["A", "B", "C", "D", "E"]

SUBJECTS = ["Arabe", "Français", "Math", "Physique", "SVT", "Anglais"]

# exemple: combien de chapitres par (subject) au départ
UNITS_COUNT_BY_SUBJECT = {
    "Français": 4,
    "Arabe": 3,
    "Math": 6,
    "SVT": 6,
    "Physique": 6,
    "Anglais": 4,
}

def run_seed_structure():
    with Session(engine) as session:
        # 1) levels
        levels_by_code = {}
        for code, name, cycle in LEVELS:
            lvl = session.exec(select(Level).where(Level.code == code)).first()
            if not lvl:
                lvl = Level(code=code, name=name, cycle=cycle)
                session.add(lvl)
                session.commit()
                session.refresh(lvl)
            levels_by_code[code] = lvl

        # 2) subjects
        subjects_by_name = {}
        for s in SUBJECTS:
            subj = session.exec(select(Subject).where(Subject.name == s)).first()
            if not subj:
                subj = Subject(name=s)
                session.add(subj)
                session.commit()
                session.refresh(subj)
            subjects_by_name[s] = subj

        # 3) groups A-E per level
        for lvl in levels_by_code.values():
            for gcode in GROUP_CODES:
                grp = session.exec(
                    select(Group).where(Group.level_id == lvl.id, Group.code == gcode)
                ).first()
                if not grp:
                    grp = Group(level_id=lvl.id, code=gcode, name=f"Groupe {gcode}", is_active=True)
                    session.add(grp)
            session.commit()

        # 4) units (chapitres) per (level, subject)
        for lvl in levels_by_code.values():
            for sname, subj in subjects_by_name.items():
                n_units = UNITS_COUNT_BY_SUBJECT.get(sname, 4)
                for idx in range(1, n_units + 1):
                    title = f"Chapitre {idx}"
                    unit = session.exec(
                        select(Unit).where(
                            Unit.level_id == lvl.id,
                            Unit.subject_id == subj.id,
                            Unit.order_index == idx
                        )
                    ).first()
                    if not unit:
                        unit = Unit(level_id=lvl.id, subject_id=subj.id, title=title, order_index=idx)
                        session.add(unit)
                session.commit()

        print("✅ Seed structure done (levels, groups, subjects, units).")

if __name__ == "__main__":
    run_seed_structure()
