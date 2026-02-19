import React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../../api/client";
import { Card, CardContent } from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";

type Level = { id: number; code: string; name: string; cycle?: string | null };

export default function Levels() {
  const qc = useQueryClient();
  const [code, setCode] = React.useState("");
  const [name, setName] = React.useState("");
  const [cycle, setCycle] = React.useState("");

  const [editing, setEditing] = React.useState<Level | null>(null);
  const [eCode, setECode] = React.useState("");
  const [eName, setEName] = React.useState("");
  const [eCycle, setECycle] = React.useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["admin-levels"],
    queryFn: async () => (await api.get<Level[]>("/admin/levels")).data,
  });

  const createMut = useMutation({
    mutationFn: async () =>
      (await api.post("/admin/levels", { code: code.trim(), name: name.trim(), cycle: cycle.trim() || null })).data,
    onSuccess: () => {
      setCode(""); setName(""); setCycle("");
      qc.invalidateQueries({ queryKey: ["admin-levels"] });
    },
  });

  const updateMut = useMutation({
    mutationFn: async () => {
      if (!editing) return;
      return (await api.put(`/admin/levels/${editing.id}`, { code: eCode.trim(), name: eName.trim(), cycle: eCycle.trim() || null })).data;
    },
    onSuccess: () => {
      setEditing(null);
      qc.invalidateQueries({ queryKey: ["admin-levels"] });
    },
  });

  const deleteMut = useMutation({
    mutationFn: async (id: number) => (await api.delete(`/admin/levels/${id}`)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-levels"] }),
  });

  return (
    <div className="p-6 space-y-4">
      <div className="text-xl font-semibold">Niveaux (Levels)</div>

      <Card>
        <CardContent className="p-4 grid grid-cols-1 md:grid-cols-4 gap-2">
          <Input placeholder="Code (ex: 6AC)" value={code} onChange={(e) => setCode(e.target.value)} />
          <Input placeholder="Nom (ex: 6ème année collège)" value={name} onChange={(e) => setName(e.target.value)} />
          <Input placeholder="Cycle (optionnel)" value={cycle} onChange={(e) => setCycle(e.target.value)} />
          <Button onClick={() => createMut.mutate()} disabled={!code.trim() || !name.trim() || createMut.isPending}>
            Ajouter
          </Button>
        </CardContent>
      </Card>

      {isLoading && <div>Chargement...</div>}

      <div className="space-y-2">
        {(data ?? []).map((l) => (
          <Card key={l.id}>
            <CardContent className="p-4 flex items-center justify-between gap-3">
              {editing?.id === l.id ? (
                <div className="flex-1 grid grid-cols-1 md:grid-cols-5 gap-2">
                  <Input value={eCode} onChange={(e) => setECode(e.target.value)} />
                  <Input value={eName} onChange={(e) => setEName(e.target.value)} className="md:col-span-2" />
                  <Input value={eCycle} onChange={(e) => setECycle(e.target.value)} />
                  <div className="flex gap-2">
                    <Button onClick={() => updateMut.mutate()} disabled={!eCode.trim() || !eName.trim() || updateMut.isPending}>
                      Enregistrer
                    </Button>
                    <Button variant="outline" onClick={() => setEditing(null)}>
                      Annuler
                    </Button>
                  </div>
                </div>
              ) : (
                <>
                  <div>
                    <div className="font-semibold">{l.code} — {l.name}</div>
                    {l.cycle && <div className="text-sm text-slate-600">Cycle: {l.cycle}</div>}
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      onClick={() => {
                        setEditing(l);
                        setECode(l.code);
                        setEName(l.name);
                        setECycle(l.cycle ?? "");
                      }}
                    >
                      Modifier
                    </Button>
                    <Button variant="destructive" onClick={() => deleteMut.mutate(l.id)} disabled={deleteMut.isPending}>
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
