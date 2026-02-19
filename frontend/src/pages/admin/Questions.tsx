import React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../../api/client";
import { Card, CardContent } from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";

type Level = { id: number; code: string };
type Subject = { id: number; name: string };
type Unit = { id: number; level_id: number; subject_id: number; title: string };
type Question = {
  id: number;
  unit_id: number;
  type: "TF" | "SINGLE" | "MULTI";
  statement: string;
  options?: any;
  correct_answer: any;
  explanation?: string;
  image_url?: string | null;
  is_active?: boolean;
};

function safeParseJSON(s: string) {
  try { return JSON.parse(s); } catch { return null; }
}

export default function Questions() {
  const qc = useQueryClient();
  const [unitId, setUnitId] = React.useState<number | "">("");
  const [type, setType] = React.useState<Question["type"]>("SINGLE");
  const [statement, setStatement] = React.useState("");
  const [options, setOptions] = React.useState(`{"A":"Option A","B":"Option B"}`);
  const [correct, setCorrect] = React.useState(`{"value":"A"}`);
  const [explanation, setExplanation] = React.useState("");

  const levelsQ = useQuery({ queryKey: ["admin-levels"], queryFn: async () => (await api.get<Level[]>("/admin/levels")).data });
  const subjectsQ = useQuery({ queryKey: ["admin-subjects"], queryFn: async () => (await api.get<Subject[]>("/admin/subjects")).data });
  const unitsQ = useQuery({ queryKey: ["admin-units"], queryFn: async () => (await api.get<Unit[]>("/admin/units")).data });

  const questionsQ = useQuery({
    queryKey: ["admin-questions", unitId],
    queryFn: async () => (await api.get<Question[]>("/admin/questions", { params: { unit_id: unitId || undefined } })).data,
  });

  const createMut = useMutation({
    mutationFn: async () => {
      if (!unitId) throw new Error("Unit required");
      const opt = safeParseJSON(options);
      const cor = safeParseJSON(correct);
      if (opt === null) throw new Error("Options JSON invalide");
      if (cor === null) throw new Error("Correct_answer JSON invalide");

      return (await api.post("/admin/questions", {
        unit_id: Number(unitId),
        type,
        statement: statement.trim(),
        options: opt,
        correct_answer: cor,
        explanation: explanation.trim(),
        image_url: null,
        is_active: true,
      })).data;
    },
    onSuccess: () => {
      setStatement(""); setExplanation("");
      qc.invalidateQueries({ queryKey: ["admin-questions", unitId] });
    },
  });

  const disableMut = useMutation({
    mutationFn: async (id: number) => (await api.delete(`/admin/questions/${id}`)).data, // soft disable
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-questions", unitId] }),
  });

  const levels = levelsQ.data ?? [];
  const subjects = subjectsQ.data ?? [];
  const units = unitsQ.data ?? [];
  const questions = questionsQ.data ?? [];

  const levelLabel = (id: number) => levels.find((l) => l.id === id)?.code ?? `#${id}`;
  const subjectLabel = (id: number) => subjects.find((s) => s.id === id)?.name ?? `#${id}`;

  return (
    <div className="p-6 space-y-4">
      <div className="text-xl font-semibold">Questions (Banque)</div>

      <Card>
        <CardContent className="p-4 space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
            <select
              className="h-10 rounded-md border px-3"
              value={unitId}
              onChange={(e) => setUnitId(e.target.value ? Number(e.target.value) : "")}
            >
              <option value="">Choisir unité</option>
              {units.map((u) => (
                <option key={u.id} value={u.id}>
                  {levelLabel(u.level_id)} — {subjectLabel(u.subject_id)} — {u.title}
                </option>
              ))}
            </select>

            <select className="h-10 rounded-md border px-3" value={type} onChange={(e) => setType(e.target.value as any)}>
              <option value="SINGLE">QCM (choix unique)</option>
              <option value="TF">Vrai / Faux</option>
              <option value="MULTI">Choix multiple</option>
            </select>

            <Button onClick={() => createMut.mutate()} disabled={!unitId || !statement.trim() || createMut.isPending}>
              Ajouter question
            </Button>
          </div>

          <Input placeholder="Énoncé / statement" value={statement} onChange={(e) => setStatement(e.target.value)} />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            <textarea
              className="min-h-[120px] w-full rounded-md border p-2 font-mono text-sm"
              value={options}
              onChange={(e) => setOptions(e.target.value)}
              placeholder='options JSON ex: {"A":"...","B":"..."}'
            />
            <textarea
              className="min-h-[120px] w-full rounded-md border p-2 font-mono text-sm"
              value={correct}
              onChange={(e) => setCorrect(e.target.value)}
              placeholder='correct_answer JSON ex: {"value":"A"} ou {"values":["A","C"]}'
            />
          </div>

          <Input placeholder="Explication (optionnel)" value={explanation} onChange={(e) => setExplanation(e.target.value)} />

          {createMut.isError && (
            <div className="text-sm text-red-600">
              {(createMut.error as any)?.message || "Erreur création"}
            </div>
          )}
        </CardContent>
      </Card>

      <div className="space-y-2">
        {questions.map((q) => (
          <Card key={q.id}>
            <CardContent className="p-4 flex items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="text-sm text-slate-500">#{q.id} — {q.type}</div>
                <div className="font-semibold">{q.statement}</div>
                {q.explanation && <div className="text-sm text-slate-600">Explication: {q.explanation}</div>}
              </div>
              <Button
                variant="destructive"
                onClick={() => disableMut.mutate(q.id)}
                disabled={disableMut.isPending}
              >
                Désactiver
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
