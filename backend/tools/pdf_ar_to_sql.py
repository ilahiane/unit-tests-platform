#!/usr/bin/env python3
# -*- coding: utf-8 -*-

import sys
import json
import re
import pdfplumber

# On détecte arabe et on "retourne" (pdfplumber sort souvent inversé en RTL)
AR_RE = re.compile(r"[\u0600-\u06FF]")

def rtl_fix(s: str) -> str:
    s = (s or "").strip()
    if not s:
        return s
    if AR_RE.search(s):
        return s[::-1]
    return s

# options dans le PDF: "- أ" "- ب" "- ج" "- د" "- هـ"
AR_LETTER_TO_KEY = {
    "أ": "A", "ا": "A",
    "ب": "B",
    "ج": "C",
    "د": "D",
    "هـ": "E", "ه": "E",
}

def full_text(pdf_path: str) -> str:
    with pdfplumber.open(pdf_path) as pdf:
        parts = []
        for page in pdf.pages:
            txt = page.extract_text() or ""
            parts.append(txt)
        return "\n".join(parts)

def clean_opt_text(s: str) -> str:
    s = (s or "").replace("√", "").strip()
    s = s.lstrip(".").strip()
    s = re.sub(r"\s+", " ", s)
    return s

def parse_questions(text: str):
    """
    Split par marqueur -<num> (ex: -1, -2 ...)
    Puis options avec suffixe "- أ" "- ب" ...
    Détecte la réponse correcte par le symbole √ (ligne séparée ou dans la même ligne).
    """
    # repère les -1 -2 etc (pas les "- أ" car pas de chiffre)
    matches = list(re.finditer(r"-\s*(\d+)\b", text))
    blocks = []
    for i, m in enumerate(matches):
        qnum = int(m.group(1))
        start = text.rfind("\n", 0, m.start())
        start = 0 if start == -1 else start
        end = matches[i + 1].start() if i + 1 < len(matches) else len(text)
        blocks.append((qnum, text[start:end].strip()))

    # dédupliquer par num
    dedup = {}
    for qnum, block in blocks:
        if qnum not in dedup:
            dedup[qnum] = block

    out = []
    for qnum in sorted(dedup):
        block = dedup[qnum]
        lines = [ln.strip() for ln in block.splitlines() if ln.strip()]

        # statement jusqu'à options
        stmt_lines = []
        opt_lines = []
        for ln in lines:
            if re.search(r"-\s*[أابجدههـ]\s*$", ln) or ln == "√" or "√" in ln:
                opt_lines.append(ln)
            else:
                if opt_lines:
                    opt_lines.append(ln)
                else:
                    stmt_lines.append(ln)

        statement = " ".join(stmt_lines).strip()
        statement = re.sub(rf"-\s*{qnum}\s*$", "", statement).strip()
        statement = rtl_fix(statement)

        options = {}
        correct = []

        i = 0
        while i < len(opt_lines):
            ln = opt_lines[i]
            if ln == "√":
                i += 1
                continue

            is_correct = ("√" in ln)
            ln2 = ln.replace("√", "").strip()

            m = re.search(r"(.*)\-\s*([أابجدههـ]|ه)\s*$", ln2)
            if m:
                opt_text = rtl_fix(clean_opt_text(m.group(1)))
                letter = m.group(2)
                key = AR_LETTER_TO_KEY.get(letter, letter)

                # si la ligne suivante est "√", c'est correct
                if i + 1 < len(opt_lines) and opt_lines[i + 1] == "√":
                    is_correct = True

                if key not in options:
                    options[key] = opt_text
                if is_correct and key not in correct:
                    correct.append(key)

            i += 1

        out.append({
            "num": qnum,
            "statement": statement,
            "options": options,
            "correct": correct
        })

    return out

def to_insert_sql(unit_id: int, part_name: str, qs):
    rows = []
    for q in qs:
        opts = q["options"] or {}
        corr = q["correct"] or []

        # si pas détecté, fallback: première option
        if not corr and opts:
            corr = [next(iter(opts.keys()))]

        qtype = "SINGLE" if len(corr) == 1 else "MULTI"
        options_json = json.dumps(opts, ensure_ascii=False)
        if qtype == "SINGLE":
            correct_json = json.dumps({"value": corr[0]}, ensure_ascii=False)
        else:
            correct_json = json.dumps({"values": corr}, ensure_ascii=False)

        statement = q["statement"].replace("'", "''")

        rows.append(
            f"( {unit_id}, '{part_name}', '{qtype}', '{statement}', "
            f"'{options_json}'::jsonb, '{correct_json}'::jsonb, '', true, now(), now() )"
        )
    return rows

def main():
    if len(sys.argv) != 6:
        print("Usage: pdf_ar_to_sql.py <UNIT_ID> <imla.pdf> <tarakib.pdf> <sarf.pdf> <out.sql>")
        sys.exit(1)

    unit_id = int(sys.argv[1])
    imla_pdf = sys.argv[2]
    tarakib_pdf = sys.argv[3]
    sarf_pdf = sys.argv[4]
    out_sql = sys.argv[5]

    imla_txt = full_text(imla_pdf)
    tarakib_txt = full_text(tarakib_pdf)
    sarf_txt = full_text(sarf_pdf)

    qs_imla = parse_questions(imla_txt)[:20]
    qs_tarakib = parse_questions(tarakib_txt)[:20]
    qs_sarf = parse_questions(sarf_txt)[:20]

    all_rows = []
    all_rows += to_insert_sql(unit_id, "الإملاء", qs_imla)
    all_rows += to_insert_sql(unit_id, "التراكيب", qs_tarakib)
    all_rows += to_insert_sql(unit_id, "الصرف و التحويل", qs_sarf)

    with open(out_sql, "w", encoding="utf-8") as f:
        f.write("-- Auto-generated from PDFs\n")
        f.write("BEGIN;\n")
        f.write("INSERT INTO questions (unit_id, part, type, statement, options, correct_answer, explanation, is_active, created_at, updated_at)\n")
        f.write("VALUES\n  " + ",\n  ".join(all_rows) + ";\n")
        f.write("COMMIT;\n")

    print(f"OK: écrit {out_sql} ({len(all_rows)} rows)")

if __name__ == "__main__":
    main()
