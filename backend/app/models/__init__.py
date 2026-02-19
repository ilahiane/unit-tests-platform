# backend/app/models/__init__.py
from .enums import Role, QuestionType, AttemptStatus
from .user import User, StudentProfile, TeacherProfile
from .school import Level, Group, Subject, LevelSubject, Unit
from .question import Question
from .test import Test
from .test_group import TestGroup

from .attempt import Attempt, AttemptQuestion, StudentAnswer
from .teacher_assignment import TeacherAssignment

__all__ = [
    "Role",
    "QuestionType",
    "AttemptStatus",
    "User",
    "StudentProfile",
    "TeacherProfile",
    "Level",
    "Group",
    "Subject",
    "LevelSubject",
    "Unit",
    "Question",
    "Test",
    "TestGroup",
    "Attempt",
    "AttemptQuestion",
    "StudentAnswer",
    "TeacherAssignment",
]
