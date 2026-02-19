"""add_question_part

Revision ID: 6995fa4d7e3d
Revises: c38c6d7e7cc1
Create Date: 2026-02-04 10:36:00.846781

"""
from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision = "6995fa4d7e3d"
down_revision = "c38c6d7e7cc1"
branch_labels = None
depends_on = None


def upgrade():
    # Ajouter "part" (ex: "Grammaire", "Lexique", "Conjugaison", "Orthographe",
    # "الصرف و التحويل", "التراكيب", "الإملاء", etc.)
    op.add_column("questions", sa.Column("part", sa.String(length=80), nullable=True))
    op.create_index(op.f("ix_questions_part"), "questions", ["part"], unique=False)


def downgrade():
    op.drop_index(op.f("ix_questions_part"), table_name="questions")
    op.drop_column("questions", "part")
