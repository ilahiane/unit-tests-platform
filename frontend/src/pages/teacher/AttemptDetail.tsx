// src/pages/teacher/AttemptDetail.tsx
import { useQuery } from "@tanstack/react-query";
import { useNavigate, useParams } from "react-router-dom";
import { attemptDetail } from "../../api/teacher";
import { Card, CardContent } from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import { Badge } from "../../components/ui/badge";

function pretty(v: any) {
  if (v == null) return "—";
  if (typeof v === "string") return v;
  return JSON.stringify(v);
}

export default function AttemptDetail() {
  const { attemptId } = useParams();
  const nav = useNavigate();
  const id = Number(attemptId);

  const q = useQuery({
    queryKey: ["t.attemptDetail", id],
    queryFn: () => attemptDetail(id),
    enabled: Number.isFinite(id) && id > 0,
  });

  const a = q.data?.attempt;

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Détail tentative</h1>
        <Button variant="outline" onClick={() => nav(-1)}>
          Retour
        </Button>
      </div>

      <Card>
        <CardContent className="p-4">
          {q.isLoading && <div className="text-sm text-slate-600">Chargement…</div>}
          {q.error && <div className="text-sm text-red-600">Erreur de chargement</div>}

          {a ? (
            <div className="space-y-1">
              <div className="text-sm text-slate-700">
                Attempt #{a.id} • Test #{a.test_id} • Student #{a.student_id}
              </div>
              <div className="text-sm text-slate-700">
                Status: <span className="font-medium">{a.status}</span> • Score:{" "}
                <span className="font-medium">{a.score ?? "—"}</span>
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>

      {(q.data?.items ?? []).map((it) => (
        <Card key={`${it.question_id}-${it.order_index}`}>
          <CardContent className="p-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="font-medium">
                Q{it.order_index + 1} — {it.type}
              </div>

              {it.is_correct === true ? (
                <Badge>Correct</Badge>
              ) : it.is_correct === false ? (
                <Badge>Faux</Badge>
              ) : (
                <Badge>—</Badge>
              )}
            </div>

            <div className="text-sm">{it.statement}</div>

            {it.image_url ? (
              <img className="max-w-full rounded-xl border" src={it.image_url} alt="question" />
            ) : null}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
              <div className="rounded-xl border p-3">
                <div className="font-medium mb-1">Réponse élève</div>
                <div className="text-slate-700 whitespace-pre-wrap">{pretty(it.student_answer)}</div>
              </div>
              <div className="rounded-xl border p-3">
                <div className="font-medium mb-1">Correction</div>
                <div className="text-slate-700 whitespace-pre-wrap">{pretty(it.correct_answer)}</div>
              </div>
            </div>

            {it.explanation ? (
              <div className="rounded-xl border p-3 text-sm">
                <div className="font-medium mb-1">Explication</div>
                <div className="text-slate-700 whitespace-pre-wrap">{it.explanation}</div>
              </div>
            ) : null}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
