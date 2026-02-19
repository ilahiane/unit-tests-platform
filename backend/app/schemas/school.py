from pydantic import BaseModel
from typing import Optional

class LevelIn(BaseModel):
    code: str
    name: str
    cycle: str

class LevelOut(LevelIn):
    id: int

class GroupIn(BaseModel):
    level_id: int
    name: str
    code: str
    is_active: bool = True

class GroupOut(GroupIn):
    id: int

class SubjectIn(BaseModel):
    name: str

class SubjectOut(SubjectIn):
    id: int

class UnitIn(BaseModel):
    level_id: int
    subject_id: int
    title: str
    order_index: int = 1

class UnitOut(UnitIn):
    id: int
