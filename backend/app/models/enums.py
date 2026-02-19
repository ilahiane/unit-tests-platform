from enum import Enum

class Role(str, Enum):
    ADMIN = "ADMIN"
    TEACHER = "TEACHER"
    STUDENT = "STUDENT"

class QuestionType(str, Enum):
    TF = "TF"
    SINGLE = "SINGLE"
    MULTI = "MULTI"

class AttemptStatus(str, Enum):
    STARTED = "STARTED"
    SUBMITTED = "SUBMITTED"
