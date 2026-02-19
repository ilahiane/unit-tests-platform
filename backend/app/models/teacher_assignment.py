from typing import Optional
from sqlmodel import SQLModel, Field, UniqueConstraint


class TeacherAssignment(SQLModel, table=True):
    __tablename__ = "teacher_assignments"
    __table_args__ = (
        UniqueConstraint(
            "teacher_id", "level_id", "subject_id", "group_id",
            name="uq_teacher_assignment"
        ),
    )

    id: Optional[int] = Field(default=None, primary_key=True)

    teacher_id: int = Field(foreign_key="users.id", index=True)
    level_id: int = Field(foreign_key="levels.id", index=True)
    subject_id: int = Field(foreign_key="subjects.id", index=True)

    # group_id = NULL => prof autorisé sur tout le niveau pour cette matière
    group_id: Optional[int] = Field(default=None, foreign_key="groups.id", index=True)

    is_active: bool = Field(default=True, index=True)
