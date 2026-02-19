BEGIN;

WITH parsed AS (
  SELECT
    u.id AS teacher_id,
    lower(split_part(u.email, '_', 2)) AS subject_key,
    upper(split_part(split_part(u.email, '_', 3), '@', 1)) AS level_code
  FROM users u
  WHERE u.role = 'TEACHER'
    AND u.email ILIKE 'teacher\_%\_%@%'
),
mapped AS (
  SELECT
    p.teacher_id,
    l.id AS level_id,
    s.id AS subject_id
  FROM parsed p
  JOIN levels l ON l.code = p.level_code
  JOIN subjects s ON s.name = CASE p.subject_key
    WHEN 'francais'  THEN 'Français'
    WHEN 'math'      THEN 'Mathématiques'
    WHEN 'arabe'     THEN 'Arabe'
    WHEN 'anglais'   THEN 'Anglais'
    WHEN 'sciences'  THEN 'Sciences'
    ELSE NULL
  END
  WHERE s.id IS NOT NULL
    AND p.level_code IN ('5AP','6AP')
)

-- 1) activer celles déjà existantes (ALL GROUPS => group_id NULL)
UPDATE teacher_assignments ta
SET is_active = true
FROM mapped m
WHERE ta.teacher_id = m.teacher_id
  AND ta.level_id   = m.level_id
  AND ta.subject_id = m.subject_id
  AND ta.group_id IS NULL;

-- 2) insérer celles manquantes
INSERT INTO teacher_assignments (teacher_id, level_id, subject_id, group_id, is_active)
SELECT m.teacher_id, m.level_id, m.subject_id, NULL, true
FROM mapped m
WHERE NOT EXISTS (
  SELECT 1
  FROM teacher_assignments ta
  WHERE ta.teacher_id = m.teacher_id
    AND ta.level_id   = m.level_id
    AND ta.subject_id = m.subject_id
    AND ta.group_id IS NULL
);

COMMIT;
