import React from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api } from "../../api/client";
import { Card, CardContent } from "../../components/ui/card";
import { Button } from "../../components/ui/button";

type Q = {
  attempt_question_id: number;
  order_index: number;
  question_id: number;
  type: "TF" | "SINGLE" | "MULTI" | string;
  statement: string;
  options?: any; // backend peut renvoyer list OR dict, on gère les 2
  image_url?: string | null;
};

function normalizeOptions(opts: any): Array<{ id: string; text: string }> {
  // Cas 1: backend renvoie déjà [{id,text}, ...]
  if (Array.isArray(opts)) {
    return opts
      .map((x) => ({
        id: String(x?.id ?? x?.value ?? ""),
        text: String(x?.text ?? x?.label ?? x?.title ?? ""),
      }))
      .filter((x) => x.id);
  }

  // Cas 2: backend renvoie un dict {A:"...", B:"..."}
  if (opts && typeof opts === "object") {
    return Object.entries(opts).map(([k, v]) => ({
      id: String(k),
      text: String(v),
    }));
  }

  return [];
}

export default function TakeTest() {
  const { testId } = useParams();
  const nav = useNavigate();

  const [loading, setLoading] = React.useState(true);
  const [err, setErr] = React.useState("");

  const [attemptId, setAttemptId] = React.useState<number | null>(null);
  const [questions, setQuestions] = React.useState<Q[]>([]);
  const [idx, setIdx] = React.useState(0);

  // answers map: attempt_question_id -> payload answer (JSON)
  const [answers, setAnswers] = React.useState<Record<number, any>>({});

  const load = React.useCallback(async () => {
    setErr("");
    setLoading(true);
    try {
      const { data } = await api.post(`/student/tests/${testId}/start`);
      setAttemptId(data.attempt_id);
      setQuestions(Array.isArray(data.questions) ? data.questions : []);
      setIdx(0);
    } catch (e: any) {
      const msg =
        e?.response?.data?.detail?.message ||
        e?.response?.data?.detail ||
        e?.message ||
        "Erreur au démarrage du test";
      setErr(String(msg));

      // si token invalide => retour login
      if (String(msg).toLowerCase().includes("token")) {
        nav("/login", { replace: true });
      }
    } finally {
      setLoading(false);
    }
  }, [testId, nav]);

  React.useEffect(() => {
    if (testId) load();
  }, [testId, load]);

  const q = questions[idx];

  const saveAnswer = async (attempt_question_id: number, answerPayload: any) => {
    if (!attemptId) return;
    setAnswers((m) => ({ ...m, [attempt_question_id]: answerPayload }));
    try {
      await api.post(
        `/student/attempts/${attemptId}/answer`,
        { answer: answerPayload },
        { params: { attempt_question_id } }
      );
    } catch (e: any) {
      const msg =
        e?.response?.data?.detail?.message ||
        e?.response?.data?.detail ||
        e?.message ||
        "Erreur en sauvegardant la réponse";
      setErr(String(msg));
    }
  };

  const answeredCount = React.useMemo(() => {
    return Object.keys(answers).length;
  }, [answers]);

  if (loading) return <div className="p-6">Loading...</div>;

  if (err) {
    return (
      <div className="p-6">
        <div className="text-red-600 font-semibold">Erreur</div>
        <div className="text-sm text-slate-700 mt-1">{err}</div>
        <div className="mt-4 flex gap-2">
          <Button onClick={load}>Réessayer</Button>
          <Button variant="outline" onClick={() => nav("/app/student")}>
            Retour Dashboard
          </Button>
        </div>
      </div>
    );
  }

  if (!q) {
    return (
      <div className="p-6">
        <div className="font-semibold">Aucune question</div>
        <div className="text-sm text-slate-600 mt-1">
          Vérifie que la banque de questions contient au moins {`n_questions`} questions actives pour cette unité.
        </div>
        <div className="mt-4">
          <Button onClick={() => nav("/app/student")}>Retour</Button>
        </div>
      </div>
    );
  }

  const currentAnswer = answers[q.attempt_question_id];

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <div className="text-sm text-slate-500">
            Question {idx + 1}/{questions.length} — Répondu: {answeredCount}/{questions.length}
          </div>
          <div className="text-lg font-semibold">Passer le test</div>
        </div>

        <Button
          variant="outline"
          onClick={() => {
            if (!attemptId) return;
            nav(`/app/student/attempts/${attemptId}/review`);
          }}
        >
          Vérifier / Soumettre
        </Button>
      </div>

      <Card>
        <CardContent>
          <div className="font-semibold mb-2">{q.statement}</div>

          {q.image_url ? (
            <div className="mb-3">
              <img
                src={q.image_url}
                alt="question"
                className="max-h-72 rounded-xl border"
              />
            </div>
          ) : null}

          {/* TF */}
          {q.type === "TF" && (
            <div className="flex gap-2">
              <Button
                variant={currentAnswer?.value === true ? "default" : "outline"}
                onClick={() => saveAnswer(q.attempt_question_id, { value: true })}
              >
                Vrai
              </Button>
              <Button
                variant={currentAnswer?.value === false ? "default" : "outline"}
                onClick={() => saveAnswer(q.attempt_question_id, { value: false })}
              >
                Faux
              </Button>
            </div>
          )}

          {/* SINGLE */}
          {q.type === "SINGLE" && (
            <div className="space-y-2">
              {normalizeOptions(q.options).map((op) => (
                <label
                  key={op.id}
                  className="flex items-center gap-2 rounded-xl border p-3 cursor-pointer"
                >
                  <input
                    type="radio"
                    name={`q-${q.attempt_question_id}`}
                    checked={currentAnswer?.value === op.id}
                    onChange={() => saveAnswer(q.attempt_question_id, { value: op.id })}
                  />
                  <span>{op.id}. {op.text}</span>
                </label>
              ))}
            </div>
          )}

          {/* MULTI */}
          {q.type === "MULTI" && (
            <div className="space-y-2">
              {normalizeOptions(q.options).map((op) => {
                const values: string[] = Array.isArray(currentAnswer?.values)
                  ? currentAnswer.values
                  : [];
                const checked = values.includes(op.id);

                return (
                  <label
                    key={op.id}
                    className="flex items-center gap-2 rounded-xl border p-3 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => {
                        const next = checked
                          ? values.filter((x) => x !== op.id)
                          : [...values, op.id];
                        saveAnswer(q.attempt_question_id, { values: next });
                      }}
                    />
                    <span>{op.id}. {op.text}</span>
                  </label>
                );
              })}
            </div>
          )}

          {q.type !== "TF" && q.type !== "SINGLE" && q.type !== "MULTI" && (
            <div className="text-sm text-slate-600">
              Type non supporté: <b>{q.type}</b>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="flex items-center justify-between">
        <Button
          variant="outline"
          disabled={idx === 0}
          onClick={() => setIdx((x) => Math.max(0, x - 1))}
        >
          Précédent
        </Button>

        <Button
          disabled={idx >= questions.length - 1}
          onClick={() => setIdx((x) => Math.min(questions.length - 1, x + 1))}
        >
          Suivant
        </Button>
      </div>
    </div>
  );
}
