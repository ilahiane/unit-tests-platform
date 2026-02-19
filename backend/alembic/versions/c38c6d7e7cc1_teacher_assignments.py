"""teacher_assignments

Revision ID: c38c6d7e7cc1
Revises: 0001_init
Create Date: 2026-02-03 22:39:56.656651
"""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision = "c38c6d7e7cc1"
down_revision = "0001_init"
branch_labels = None
depends_on = None


def upgrade():
    # ✅ 0) Create Postgres ENUM types BEFORE using them
    attemptstatus = postgresql.ENUM("STARTED", "SUBMITTED", name="attemptstatus")
    questiontype = postgresql.ENUM("TF", "SINGLE", "MULTI", name="questiontype")
    role_enum = postgresql.ENUM("ADMIN", "TEACHER", "STUDENT", name="role")

    bind = op.get_bind()
    attemptstatus.create(bind, checkfirst=True)
    questiontype.create(bind, checkfirst=True)
    role_enum.create(bind, checkfirst=True)

    # ✅ 1) New tables
    op.create_table(
        "level_subjects",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("level_id", sa.Integer(), nullable=False),
        sa.Column("subject_id", sa.Integer(), nullable=False),
        sa.ForeignKeyConstraint(["level_id"], ["levels.id"]),
        sa.ForeignKeyConstraint(["subject_id"], ["subjects.id"]),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("level_id", "subject_id", name="uq_level_subject"),
    )
    op.create_index(op.f("ix_level_subjects_level_id"), "level_subjects", ["level_id"], unique=False)
    op.create_index(op.f("ix_level_subjects_subject_id"), "level_subjects", ["subject_id"], unique=False)

    op.create_table(
        "teacher_assignments",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("teacher_id", sa.Integer(), nullable=False),
        sa.Column("level_id", sa.Integer(), nullable=False),
        sa.Column("subject_id", sa.Integer(), nullable=False),
        sa.Column("group_id", sa.Integer(), nullable=True),
        sa.Column("is_active", sa.Boolean(), nullable=False),
        sa.ForeignKeyConstraint(["group_id"], ["groups.id"]),
        sa.ForeignKeyConstraint(["level_id"], ["levels.id"]),
        sa.ForeignKeyConstraint(["subject_id"], ["subjects.id"]),
        sa.ForeignKeyConstraint(["teacher_id"], ["users.id"]),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("teacher_id", "level_id", "subject_id", "group_id", name="uq_teacher_assignment"),
    )
    op.create_index(op.f("ix_teacher_assignments_group_id"), "teacher_assignments", ["group_id"], unique=False)
    op.create_index(op.f("ix_teacher_assignments_is_active"), "teacher_assignments", ["is_active"], unique=False)
    op.create_index(op.f("ix_teacher_assignments_level_id"), "teacher_assignments", ["level_id"], unique=False)
    op.create_index(op.f("ix_teacher_assignments_subject_id"), "teacher_assignments", ["subject_id"], unique=False)
    op.create_index(op.f("ix_teacher_assignments_teacher_id"), "teacher_assignments", ["teacher_id"], unique=False)

    # ✅ 2) Cast VARCHAR -> ENUM safely (Postgres needs USING)
    # Normalize any old values if they were like "AttemptStatus.STARTED"
    op.execute("UPDATE attempts SET status = split_part(status, '.', 2) WHERE status LIKE '%.%'")
    op.execute("UPDATE questions SET type  = split_part(type,  '.', 2) WHERE type  LIKE '%.%'")
    op.execute("UPDATE users SET role      = split_part(role,  '.', 2) WHERE role  LIKE '%.%'")

    op.alter_column(
        "attempts",
        "status",
        existing_type=sa.VARCHAR(),
        type_=attemptstatus,
        postgresql_using="status::text::attemptstatus",
        existing_nullable=False,
    )

    op.alter_column(
        "questions",
        "type",
        existing_type=sa.VARCHAR(),
        type_=questiontype,
        postgresql_using="type::text::questiontype",
        existing_nullable=False,
    )

    # ✅ 3) Avoid sqlmodel.AutoString() in migrations (no import)
    # Keep them as TEXT (safe) OR convert to String. We'll keep TEXT (stable).
    # So we DO NOT alter questions.statement / questions.explanation types.

    # ✅ 4) Keep JSON columns NOT NULL (matches your models)
    # So we do NOT make correct_answer or student_answers.answer nullable.

    # ✅ 5) Fix indexes / uniques (only if they exist in your init)
    # student_answers_attempt_question_id_key may exist depending on init
    # We'll just ensure the index is unique.
    try:
        op.drop_constraint(op.f("student_answers_attempt_question_id_key"), "student_answers", type_="unique")
    except Exception:
        pass

    try:
        op.drop_index(op.f("ix_student_answers_attempt_question_id"), table_name="student_answers")
    except Exception:
        pass

    op.create_index(
        op.f("ix_student_answers_attempt_question_id"),
        "student_answers",
        ["attempt_question_id"],
        unique=True,
    )

    try:
        op.drop_constraint(op.f("subjects_name_key"), "subjects", type_="unique")
    except Exception:
        pass

    try:
        op.drop_index(op.f("ix_subjects_name"), table_name="subjects")
    except Exception:
        pass

    op.create_index(op.f("ix_subjects_name"), "subjects", ["name"], unique=True)

    op.alter_column(
        "users",
        "role",
        existing_type=sa.VARCHAR(),
        type_=role_enum,
        postgresql_using="role::text::role",
        existing_nullable=False,
    )

    try:
        op.drop_constraint(op.f("users_email_key"), "users", type_="unique")
    except Exception:
        pass

    try:
        op.drop_index(op.f("ix_users_email"), table_name="users")
    except Exception:
        pass

    op.create_index(op.f("ix_users_email"), "users", ["email"], unique=True)


def downgrade():
    # Reverse indexes for users email
    op.drop_index(op.f("ix_users_email"), table_name="users")
    op.create_index(op.f("ix_users_email"), "users", ["email"], unique=False)
    op.create_unique_constraint(op.f("users_email_key"), "users", ["email"])

    # Reverse users.role enum -> varchar
    role_enum = postgresql.ENUM("ADMIN", "TEACHER", "STUDENT", name="role")
    op.alter_column(
        "users",
        "role",
        existing_type=role_enum,
        type_=sa.VARCHAR(),
        postgresql_using="role::text",
        existing_nullable=False,
    )

    # Reverse subjects index
    op.drop_index(op.f("ix_subjects_name"), table_name="subjects")
    op.create_index(op.f("ix_subjects_name"), "subjects", ["name"], unique=False)
    op.create_unique_constraint(op.f("subjects_name_key"), "subjects", ["name"])

    # Reverse student_answers index/unique
    op.drop_index(op.f("ix_student_answers_attempt_question_id"), table_name="student_answers")
    op.create_index(op.f("ix_student_answers_attempt_question_id"), "student_answers", ["attempt_question_id"], unique=False)
    op.create_unique_constraint(op.f("student_answers_attempt_question_id_key"), "student_answers", ["attempt_question_id"])

    # Reverse questions.type enum -> varchar
    questiontype = postgresql.ENUM("TF", "SINGLE", "MULTI", name="questiontype")
    op.alter_column(
        "questions",
        "type",
        existing_type=questiontype,
        type_=sa.VARCHAR(),
        postgresql_using="type::text",
        existing_nullable=False,
    )

    # Reverse attempts.status enum -> varchar
    attemptstatus = postgresql.ENUM("STARTED", "SUBMITTED", name="attemptstatus")
    op.alter_column(
        "attempts",
        "status",
        existing_type=attemptstatus,
        type_=sa.VARCHAR(),
        postgresql_using="status::text",
        existing_nullable=False,
    )

    # Drop tables created
    op.drop_index(op.f("ix_teacher_assignments_teacher_id"), table_name="teacher_assignments")
    op.drop_index(op.f("ix_teacher_assignments_subject_id"), table_name="teacher_assignments")
    op.drop_index(op.f("ix_teacher_assignments_level_id"), table_name="teacher_assignments")
    op.drop_index(op.f("ix_teacher_assignments_is_active"), table_name="teacher_assignments")
    op.drop_index(op.f("ix_teacher_assignments_group_id"), table_name="teacher_assignments")
    op.drop_table("teacher_assignments")

    op.drop_index(op.f("ix_level_subjects_subject_id"), table_name="level_subjects")
    op.drop_index(op.f("ix_level_subjects_level_id"), table_name="level_subjects")
    op.drop_table("level_subjects")

    # Finally drop enum types (if nothing uses them)
    bind = op.get_bind()
    try:
        attemptstatus.drop(bind, checkfirst=True)
    except Exception:
        pass
    try:
        questiontype.drop(bind, checkfirst=True)
    except Exception:
        pass
    try:
        role_enum.drop(bind, checkfirst=True)
    except Exception:
        pass
