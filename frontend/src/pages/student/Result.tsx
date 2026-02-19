// frontend/src/pages/student/Result.tsx
import React from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api } from "../../api/client";
import { Card, CardContent } from "../../components/ui/card";
import { Button } from "../../components/ui/button";

type OptionsMap = Record<string, string> | null | undefined;

function normalizeOptions(options: any): Record<string, string> {
  if (!options) return {};

  // options: ["x","y","z"] -> A/B/C
  if (Array.isArray(options)) {
    if (options.every((x) => typeof x === "string")) {
      const out: Record<string, string> = {};
      options.forEach((val, idx) => {
        const key = String.fromCharCode(65 + idx);
        out[key] = String(val);
      });
      return out;
    }

    // options: [{id,text}, ...]
    const out: Record<string, string> = {};
    for (const x of options) {
      if (x && typeof x === "object") {
        const k = x.id ?? x.value ?? x.key;
        const t = x.text ?? x.label ?? x.title ?? x.value ?? "";
        if (k != null) out[String(k)] = String(t);
      }
    }
    return out;
  }

  // options: {A:"...",B:"..."}
  if (typeof options === "object") {
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(options)) out[String(k)] = String(v);
    return out;
  }

  return {};
}

function extractValue(ans: any): any {
  if (ans === null || ans === undefined) return null;
  if (typeof ans === "object") {
    if (Array.isArray(ans.values)) return ans.values;
    if (ans.value !== undefined) return ans.value;
  }
  return ans;
}

function renderAns(type: string, ans: any, options?: OptionsMap) {
  if (ans === null || ans === undefined) return "—";

  const t = String(type).toUpperCase();
  const optMap = normalizeOptions(options);

  const idToLabel = (id: any) => {
    const key = String(id);
    return optMap[key] ?? key;
  };

  const v = extractValue(ans);
  if (v === null || v === undefined) return "—";

  if (t === "MULTI") {
    if (Array.isArray(v)) return v.map(idToLabel).join(", ");
    return "—";
  }

  if (t === "TF") {
    if (typeof v === "boolean") return v ? "Vrai" : "Faux";
    if (typeof v === "string") {
      const s = v.trim().toLowerCase();
      if (["true", "vrai", "1"].includes(s)) return "Vrai";
      if (["false", "faux", "0"].includes(s)) return "Faux";
    }
    return String(v);
  }

  // SINGLE
  return idToLabel(v);
}

// Compare en “intelligent” : ID OU texte (label), avec trim + lower
function isActuallyCorrect(it: any): boolean | null {
  if (it?.student_answer == null || it?.correct_answer == null) return null;

  const t = String(it.type).toUpperCase();
  const optMap = normalizeOptions(it.options);

  const normText = (x: any) => String(x ?? "").trim().toLowerCase();

  const toIdAndLabel = (ans: any) => {
    const v = extractValue(ans);
    if (v == null) return null;

    // si c'est un id existant dans options
    if (typeof v === "string" && optMap[v] != null) {
      return { id: v, label: optMap[v] };
    }

    // sinon on considère que c'est déjà un texte
    return { id: String(v), label: String(v) };
  };

  if (t === "MULTI") {
    const sv = extractValue(it.student_answer);
    const cv = extractValue(it.correct_answer);
    if (!Array.isArray(sv) || !Array.isArray(cv)) return null;

    const sIds = sv.map((x) => String(x)).sort();
    const cIds = cv.map((x) => String(x)).sort();

    // 1) compare IDs
    if (JSON.stringify(sIds) === JSON.stringify(cIds)) return true;

    // 2) compare labels
    const sLabels = sIds.map((id) => optMap[id] ?? id).map(normText).sort();
    const cLabels = cIds.map((id) => optMap[id] ?? id).map(normText).sort();
    return JSON.stringify(sLabels) === JSON.stringify(cLabels);
  }

  if (t === "TF") {
    const sv = extractValue(it.student_answer);
    const cv = extractValue(it.correct_answer);

    const toBool = (v: any) => {
      if (typeof v === "boolean") return v;
      const s = String(v ?? "").trim().toLowerCase();
      return ["true", "vrai", "1"].includes(s);
    };

    return toBool(sv) === toBool(cv);
  }

  // SINGLE
  const s = toIdAndLabel(it.student_answer);
  const c = toIdAndLabel(it.correct_answer);
  if (!s || !c) return null;

  // compare id direct
  if (normText(s.id) === normText(c.id)) return true;

  // compare labels
  return normText(s.label) === normText(c.label);
}

export default function Result() {
  const { attemptId } = useParams();
  const nav = useNavigate();

  const { data, isLoading, error } = useQuery({
    queryKey: ["attempt-review", attemptId],
    queryFn: async () => (await api.get(`/student/attempts/${attemptId}/review`)).data,
    enabled: !!attemptId,
  });

  if (isLoading) return <div className="p-6">Loading...</div>;
  if (error) return <div className="p-6 text-red-600">Erreur chargement corrigé</div>;

  const score = data?.score ?? null;
  const items = Array.isArray(data?.items) ? data.items : [];

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-xl font-semibold">Résultat + corrigé</div>
          <div className="text-sm text-slate-600">
            Score: <b>{score ?? "—"}</b> / 20
          </div>
        </div>
        <Button variant="outline" onClick={() => nav("/app/student")}>
          Retour Dashboard
        </Button>
      </div>

      <div className="space-y-3">
        {items.map((it: any, idx: number) => {
          // IMPORTANT: on privilégie le recalcul front (car backend peut être faux)
          const fallback = isActuallyCorrect(it);
          const isCorrect =
            typeof fallback === "boolean"
              ? fallback
              : (typeof it.is_correct === "boolean" ? it.is_correct : false);

          return (
            <Card key={`${it.attempt_question_id ?? idx}-${it.question_id ?? idx}`}>
              <CardContent>
                <div className="flex items-center justify-between">
                  <div className="text-sm text-slate-500">Q{idx + 1}</div>
                  <div className={`text-sm font-semibold ${isCorrect ? "text-green-600" : "text-red-600"}`}>
                    {isCorrect ? "Correct" : "Faux"}
                  </div>
                </div>

                <div className="font-semibold mt-1">{it.statement}</div>

                <div className="mt-2 text-sm">
                  <div>
                    <span className="text-slate-600">Ta réponse: </span>
                    <b>{renderAns(it.type, it.student_answer, it.options)}</b>
                  </div>

                  <div className="mt-1">
                    <span className="text-slate-600">Réponse correcte: </span>
                    <b>{renderAns(it.type, it.correct_answer, it.options)}</b>
                  </div>

                  {it.explanation ? (
                    <div className="mt-2 text-slate-700">
                      <span className="text-slate-600">Explication: </span>
                      {it.explanation}
                    </div>
                  ) : null}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
