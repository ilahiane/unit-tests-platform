// src/pages/teacher/Tests.tsx
import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { listTests, myLevels, mySubjects, myUnits, myGroups } from "../../api/teacher";
import { Card, CardContent } from "../../components/ui/card";
import { Badge } from "../../components/ui/badge";

function fmt(dt?: string | null) {
  if (!dt) return "—";
  const d = new Date(dt);
  return Number.isFinite(d.getTime()) ? d.toLocaleString() : "—";
}

type TestRow = {
  id: number;
  title?: string | null;
  unit_id: number;
  n_questions: number;
  open_at?: string | null;
  close_at?: string | null;
  created_at?: string | null;
  is_active: boolean;
  group_ids?: number[];
};

export default function Tests() {
  const qTests = useQuery({ queryKey: ["t.tests"], queryFn: listTests });

  const qLevels = useQuery({ queryKey: ["t.myLevels"], queryFn: myLevels });
  const qSubjects = useQuery({
    queryKey: ["t.mySubjectsAll"],
    queryFn: () => mySubjects(undefined),
  });

  const combos = useMemo(() => {
    const levels = qLevels.data ?? [];
    const subjects = qSubjects.data ?? [];
    const out: Array<{ level_id: number; subject_id: number }> = [];
    for (const l of levels) for (const s of subjects) out.push({ level_id: l.id, subject_id: s.id });
    return out;
  }, [qLevels.data, qSubjects.data]);

  const qUnits = useQuery({
    queryKey: ["t.myUnitsAll", combos.map((c) => `${c.level_id}-${c.subject_id}`).join("|")],
    queryFn: async () => {
      const all: any[] = [];
      for (const c of combos) {
        try {
          const u = await myUnits(c.level_id, c.subject_id);
          all.push(...u);
        } catch {
          // ignore
        }
      }
      return all;
    },
    enabled: combos.length > 0,
  });

  const qGroups = useQuery({
    queryKey: ["t.myGroupsAll", combos.map((c) => `${c.level_id}-${c.subject_id}`).join("|")],
    queryFn: async () => {
      const all: any[] = [];
      for (const c of combos) {
        try {
          const g = await myGroups(c.level_id, c.subject_id);
          all.push(...g);
        } catch {
          // ignore
        }
      }
      return all;
    },
    enabled: combos.length > 0,
  });

  const unitMap = useMemo(() => {
    const m = new Map<number, { title: string; order_index: number }>();
    for (const u of qUnits.data ?? []) m.set(u.id, { title: u.title, order_index: u.order_index });
    return m;
  }, [qUnits.data]);

  const groupMap = useMemo(() => {
    const m = new Map<number, { name: string; code: string }>();
    for (const g of qGroups.data ?? []) m.set(g.id, { name: g.name, code: g.code });
    return m;
  }, [qGroups.data]);

  const tests: TestRow[] = qTests.data ?? [];

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Mes tests</h1>
        <Link className="text-sm underline" to="/app/teacher/tests/create">
          + Programmer un test
        </Link>
      </div>

      <Card>
        <CardContent className="p-4 space-y-3">
          {qTests.isLoading && <div className="text-sm text-slate-600">Chargement…</div>}
          {qTests.error && <div className="text-sm text-red-600">Erreur de chargement</div>}

          {!qTests.isLoading && tests.length === 0 && (
            <div className="text-sm text-slate-600">Aucun test pour le moment.</div>
          )}

          <div className="space-y-2">
            {tests.map((t) => {
              const u = unitMap.get(t.unit_id);

              const groupCodes =
                (t.group_ids ?? [])
                  .map((gid) => groupMap.get(gid)?.code || `#${gid}`)
                  .slice(0, 6)
                  .join(", ") + ((t.group_ids?.length || 0) > 6 ? "…" : "");

              const title = t.title?.trim() ? t.title.trim() : `Test #${t.id}`;

              return (
                <div key={t.id} className="rounded-xl border p-3 flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <div className="font-medium">{title}</div>
                      <Badge>{t.is_active ? "ACTIF" : "INACTIF"}</Badge>
                    </div>

                    <div className="text-sm text-slate-700">
                      <span className="font-medium">Unité:</span>{" "}
                      {u ? `${u.order_index}. ${u.title}` : `#${t.unit_id}`}
                    </div>

                    <div className="text-sm text-slate-600">
                      N: {t.n_questions} • Groupes: {t.group_ids?.length || 0}
                      {t.group_ids?.length ? ` (${groupCodes})` : ""}
                    </div>

                    <div className="text-xs text-slate-500">
                      Créé: {fmt(t.created_at)} • Ouverture: {fmt(t.open_at)} • Fermeture: {fmt(t.close_at)}
                    </div>
                  </div>

                  <div className="shrink-0">
                    <Link className="text-sm underline" to={`/app/teacher/tests/${t.id}/attempts`}>
                      Voir tentatives
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
