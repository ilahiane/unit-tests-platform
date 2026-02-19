import React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../../api/client";
import { Card, CardContent } from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";

type Level = { id: number; code: string; name: string };
type Subject = { id: number; name: string };
type Unit = { id: number; level_id: number; subject_id: number; title: string; order_index?: number };

export default function Units() {
  const qc = useQueryClient();

  const levelsQ = useQuery({
    queryKey: ["admin-levels"],
    queryFn: async () => (await api.get<Level[]>("/admin/levels")).data,
  });
  const subjectsQ = useQuery({
    queryKey: ["admin-subjects"],
    queryFn: async () => (await api.get<Subject[]>("/admin/subjects")).data,
  });
  const unitsQ = useQuery({
    queryKey: ["admin-units"],
    queryFn: async () => (await api.get<Unit[]>("/admin/units")).data,
  });

  const [levelId, setLevelId] = React.useState<number | "">("");
  const [subjectId, setSubjectId] = React.useState<number | "">("");
  const [title, setTitle] = React.useState("");
  const [orderIndex, setOrderIndex] = React.useState<string>("");

  const [editing, setEditing] = React.useState<Unit | null>(null);
  const [eLevelId, setELevelId] = React.useState<number | "">("");
  const [eSubjectId, setESubjectId] = React.useState<number | "">("");
  const [eTitle, setETitle] = React.useState("");
  const [eOrder, setEOrder] = React.useState<string>("");

  const createMut = useMutation({
    mutationFn: async () =>
      (await api.post("/admin/units", {
        level_id: Number(levelId),
        subject_id: Number(subjectId),
        title: title.trim(),
        order_index: orderIndex ? Number(orderIndex) : 0,
      })).data,
    onSuccess: () => {
      setTitle(""); setOrderIndex(""); setLevelId(""); setSubjectId("");
      qc.invalidateQueries({ queryKey: ["admin-units"] });
    },
  });

  const updateMut = useMutation({
    mutationFn: async () => {
      if (!editing) return;
      return (await api.put(`/admin/units/${editing.id}`, {
        level_id: Number(eLevelId),
        subject_id: Number(eSubjectId),
        title: eTitle.trim(),
        order_index: eOrder ? Number(eOrder) : 0,
      })).data;
    },
    onSuccess: () => {
      setEditing(null);
      qc.invalidateQueries({ queryKey: ["admin-units"] });
    },
  });

  const deleteMut = useMutation({
    mutationFn: async (id: number) => (await api.delete(`/admin/units/${id}`)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-units"] }),
  });

  const levels = levelsQ.data ?? [];
  const subjects = subjectsQ.data ?? [];
  const units = unitsQ.data ?? [];

  const levelLabel = (id: number) => levels.find((x) => x.id === id)?.code ?? `#${id}`;
  const subjectLabel = (id: number) => subjects.find((x) => x.id === id)?.name ?? `#${id}`;

  return (
    <div className="p-6 space-y-4">
      <div className="text-xl font-semibold">Unités</div>

      <Card>
        <CardContent className="p-4 grid grid-cols-1 md:grid-cols-6 gap-2">
          <select className="h-10 rounded-md border px-3" value={levelId}
            onChange={(e) => setLevelId(e.target.value ? Number(e.target.value) : "")}>
            <option value="">Niveau</option>
            {levels.map((l) => <option key={l.id} value={l.id}>{l.code}</option>)}
          </select>

          <select className="h-10 rounded-md border px-3" value={subjectId}
            onChange={(e) => setSubjectId(e.target.value ? Number(e.target.value) : "")}>
            <option value="">Matière</option>
            {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>

          <Input placeholder="Titre (ex: Unité 1 — Lecture)" value={title} onChange={(e) => setTitle(e.target.value)} className="md:col-span-2"/>
          <Input placeholder="Ordre (0..)" value={orderIndex} onChange={(e) => setOrderIndex(e.target.value)} />
          <Button onClick={() => createMut.mutate()} disabled={!levelId || !subjectId || !title.trim() || createMut.isPending}>
            Ajouter
          </Button>
        </CardContent>
      </Card>

      <div className="space-y-2">
        {units.map((u) => (
          <Card key={u.id}>
            <CardContent className="p-4 flex items-center justify-between gap-3">
              {editing?.id === u.id ? (
                <div className="flex-1 grid grid-cols-1 md:grid-cols-7 gap-2">
                  <select className="h-10 rounded-md border px-3" value={eLevelId}
                    onChange={(e) => setELevelId(e.target.value ? Number(e.target.value) : "")}>
                    <option value="">Niveau</option>
                    {levels.map((l) => <option key={l.id} value={l.id}>{l.code}</option>)}
                  </select>

                  <select className="h-10 rounded-md border px-3" value={eSubjectId}
                    onChange={(e) => setESubjectId(e.target.value ? Number(e.target.value) : "")}>
                    <option value="">Matière</option>
                    {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>

                  <Input value={eTitle} onChange={(e) => setETitle(e.target.value)} className="md:col-span-3" />
                  <Input value={eOrder} onChange={(e) => setEOrder(e.target.value)} />
                  <div className="flex gap-2">
                    <Button onClick={() => updateMut.mutate()} disabled={!eLevelId || !eSubjectId || !eTitle.trim() || updateMut.isPending}>
                      Enregistrer
                    </Button>
                    <Button variant="outline" onClick={() => setEditing(null)}>Annuler</Button>
                  </div>
                </div>
              ) : (
                <>
                  <div>
                    <div className="font-semibold">{u.title}</div>
                    <div className="text-sm text-slate-600">
                      Niveau: {levelLabel(u.level_id)} — Matière: {subjectLabel(u.subject_id)} — Ordre: {u.order_index ?? 0}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" onClick={() => {
                      setEditing(u);
                      setELevelId(u.level_id);
                      setESubjectId(u.subject_id);
                      setETitle(u.title);
                      setEOrder(String(u.order_index ?? 0));
                    }}>
                      Modifier
                    </Button>
                    <Button variant="destructive" onClick={() => deleteMut.mutate(u.id)} disabled={deleteMut.isPending}>
                      Supprimer
                    </Button>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
