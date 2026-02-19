// src/pages/teacher/Attempts.tsx
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router-dom";
import { listTests, testAttempts } from "../../api/teacher";
import { Card, CardContent } from "../../components/ui/card";
import { Input } from "../../components/ui/input";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";

function fmt(dt?: string | null) {
  if (!dt) return "—";
  const d = new Date(dt);
  return Number.isFinite(d.getTime()) ? d.toLocaleString() : "—";
}

function statusBadge(status: string) {
  const s = (status || "").toUpperCase();
  if (s === "SUBMITTED") return <Badge>SUBMITTED</Badge>;
  if (s === "STARTED") return <Badge>STARTED</Badge>;
  if (s === "NOT_STARTED") return <Badge>NOT_STARTED</Badge>;
  return <Badge>{status}</Badge>;
}

function rankStatus(status: string) {
  const s = (status || "").toUpperCase();
  if (s === "SUBMITTED") return 0;
  if (s === "STARTED") return 1;
  return 2;
}

export default function Attempts() {
  const [sp] = useSearchParams();
  const initialTestId = sp.get("test_id") ? Number(sp.get("test_id")) : null;

  const [testId, setTestId] = useState<number | null>(initialTestId);
  const [q, setQ] = useState("");

  const qTests = useQuery({ queryKey: ["t.tests"], queryFn: listTests });

  const qRows = useQuery({
    queryKey: ["t.testAttempts", testId],
    queryFn: () => testAttempts(testId as number),
    enabled: !!testId,
  });

  const filtered = useMemo(() => {
    const rows = qRows.data ?? [];
    const s = q.trim().toLowerCase();
    const base = !s
      ? rows
      : rows.filter((r) => {
          return (
            (r.student_name || "").toLowerCase().includes(s) ||
            (r.student_email || "").toLowerCase().includes(s) ||
            (r.group_name || "").toLowerCase().includes(s) ||
            (r.status || "").toLowerCase().includes(s)
          );
        });

    // tri: submitted, then started, then not_started
    return [...base].sort((a, b) => {
      const ra = rankStatus(a.status);
      const rb = rankStatus(b.status);
      if (ra !== rb) return ra - rb;
      return (a.student_name || "").localeCompare(b.student_name || "");
    });
  }, [qRows.data, q]);

  const selectedTest = useMemo(() => {
    const t = (qTests.data ?? []).find((x) => x.id === testId);
    return t ?? null;
  }, [qTests.data, testId]);

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-xl font-semibold">Tentatives</h1>
        <Link className="text-sm underline" to="/app/teacher/tests">
          ← Retour aux tests
        </Link>
      </div>

      <Card>
        <CardContent className="p-4 space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
            <div className="space-y-1">
              <div className="text-sm font-medium">Test</div>
              <select
                className="w-full h-10 rounded-xl border px-3"
                value={testId || ""}
                onChange={(e) => setTestId(e.target.value ? Number(e.target.value) : null)}
              >
                <option value="">— choisir —</option>
                {(qTests.data ?? []).map((t) => (
                  <option key={t.id} value={t.id}>
                    Test #{t.id} (unit {t.unit_id}) — N:{t.n_questions}
                  </option>
                ))}
              </select>
              {selectedTest ? (
                <div className="text-xs text-slate-600">
                  Groupes: {selectedTest.group_ids?.length || 0} • Ouverture: {fmt(selectedTest.open_at)} • Fermeture:{" "}
                  {fmt(selectedTest.close_at)}
                </div>
              ) : null}
            </div>

            <div className="space-y-1">
              <div className="text-sm font-medium">Recherche</div>
              <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nom / email / groupe / status" />
            </div>

            <div className="flex items-center justify-between md:justify-end gap-2 text-sm text-slate-600">
              <div>{qRows.isFetching ? "Chargement…" : testId ? `${filtered.length} ligne(s)` : "Sélectionne un test"}</div>
              <Button variant="outline" type="button" onClick={() => setQ("")}>
                Vider
              </Button>
            </div>
          </div>

          {qRows.error ? <div className="text-sm text-red-600">Erreur de chargement</div> : null}

          <div className="overflow-auto rounded-xl border">
            <table className="min-w-[900px] w-full text-sm">
              <thead className="bg-slate-50">
                <tr>
                  <th className="p-2 text-left">Élève</th>
                  <th className="p-2 text-left">Groupe</th>
                  <th className="p-2 text-left">Status</th>
                  <th className="p-2 text-left">Note</th>
                  <th className="p-2 text-left">Démarré</th>
                  <th className="p-2 text-left">Soumis</th>
                  <th className="p-2 text-left"></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((r) => (
                  <tr key={`${r.test_id}-${r.student_id}`} className="border-t">
                    <td className="p-2">
                      <div className="font-medium">{r.student_name}</div>
                      <div className="text-xs text-slate-600">{r.student_email}</div>
                    </td>
                    <td className="p-2">{r.group_name || "—"}</td>
                    <td className="p-2">{statusBadge(r.status)}</td>
                    <td className="p-2">{r.score == null ? "—" : `${r.score}`}</td>
                    <td className="p-2">{fmt(r.started_at)}</td>
                    <td className="p-2">{fmt(r.submitted_at)}</td>
                    <td className="p-2">
                      {r.attempt_id ? (
                        <Link className="underline" to={`/app/teacher/attempts/${r.attempt_id}`}>
                          Détail
                        </Link>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                  </tr>
                ))}

                {!qRows.isLoading && testId && filtered.length === 0 ? (
                  <tr>
                    <td className="p-3 text-slate-600" colSpan={7}>
                      Aucun résultat.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
