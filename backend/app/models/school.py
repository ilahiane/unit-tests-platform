from typing import Optional
from sqlmodel import SQLModel, Field, UniqueConstraint

class Level(SQLModel, table=True):
    __tablename__ = "levels"
    id: Optional[int] = Field(default=None, primary_key=True)
    code: str = Field(index=True)
    name: str
    cycle: str

class Group(SQLModel, table=True):
    __tablename__ = "groups"
    id: Optional[int] = Field(default=None, primary_key=True)
    level_id: int = Field(foreign_key="levels.id", index=True)
    name: str
    code: str = Field(index=True)
    is_active: bool = Field(default=True, index=True)

class Subject(SQLModel, table=True):
    __tablename__ = "subjects"
    id: Optional[int] = Field(default=None, primary_key=True)
    name: str = Field(index=True, unique=True)

class LevelSubject(SQLModel, table=True):
    __tablename__ = "level_subjects"
    __table_args__ = (UniqueConstraint("level_id", "subject_id", name="uq_level_subject"),)
    id: Optional[int] = Field(default=None, primary_key=True)
    level_id: int = Field(foreign_key="levels.id", index=True)
    subject_id: int = Field(foreign_key="subjects.id", index=True)

class Unit(SQLModel, table=True):
    __tablename__ = "units"
    id: Optional[int] = Field(default=None, primary_key=True)
    level_id: int = Field(foreign_key="levels.id", index=True)
    subject_id: int = Field(foreign_key="subjects.id", index=True)
    title: str
    order_index: int = Field(default=1, index=True)
