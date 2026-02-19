import React from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api } from "../../api/client";
import { Card, CardContent } from "../../components/ui/card";
import { Button } from "../../components/ui/button";

function isAnswered(q: any) {
  const a = q?.student_answer;
  if (!a) return false;

  const t = String(q?.type || "").toUpperCase();

  if (t === "MULTI") {
    return Array.isArray(a.values) && a.values.length > 0;
  }

  // TF ou SINGLE: value doit être non vide
  if (a.value === undefined || a.value === null) return false;
  return String(a.value).trim() !== "";
}

export default function ReviewSubmit() {
  const { attemptId } = useParams();
  const nav = useNavigate();

  const { data, isLoading, refetch } = useQuery({
    queryKey: ["attempt", attemptId],
    queryFn: async () => (await api.get(`/student/attempts/${attemptId}`)).data,
    enabled: !!attemptId,
  });

  const submittingRef = React.useRef(false);

  if (isLoading) return <div className="p-6">Loading...</div>;

  const questions = Array.isArray(data?.questions) ? data.questions : [];
  const answered = questions.filter(isAnswered).length; // ✅ FIX
  const total = questions.length;
  const status = data?.status ?? "—";

  const canSubmit = total > 0 && answered === total;

  const onSubmit = async () => {
    if (!attemptId || submittingRef.current) return;

    // ✅ Bloquer si pas fini
    if (!canSubmit) return;

    submittingRef.current = true;
    try {
      await api.post(`/student/attempts/${attemptId}/submit`);
      nav(`/app/student/attempts/${attemptId}/result`);
    } catch (e: any) {
      alert(
        e?.response?.data?.detail?.message ||
          e?.response?.data?.detail ||
          "Erreur soumission"
      );
    } finally {
      submittingRef.current = false;
      refetch();
    }
  };

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-xl font-semibold">Vérifier avant soumission</div>
          <div className="text-sm text-slate-600">
            Répondu: {answered}/{total} — Statut: {String(status)}
          </div>

          {!canSubmit && total > 0 && (
            <div className="text-sm text-red-600 mt-1">
              Réponds à toutes les questions pour pouvoir soumettre.
            </div>
          )}
        </div>

        <div className="flex gap-2">
          <Button variant="outline" onClick={() => nav(-1)}>
            Retour
          </Button>
          <Button
            onClick={onSubmit}
            disabled={!canSubmit || submittingRef.current}
          >
            Soumettre
          </Button>
        </div>
      </div>

      <div className="space-y-3">
        {questions.map((q: any, i: number) => (
          <Card key={q.attempt_question_id ?? i}>
            <CardContent>
              <div className="text-sm text-slate-500">Q{i + 1}</div>
              <div className="font-semibold">{q.statement}</div>

              <div className="mt-2 text-sm">
                <span className="text-slate-600">Ta réponse: </span>
                <b>
                  {String(q.type).toUpperCase() === "MULTI"
                    ? (q.student_answer?.values ?? []).join(", ") || "—"
                    : q.student_answer?.value ?? "—"}
                </b>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
