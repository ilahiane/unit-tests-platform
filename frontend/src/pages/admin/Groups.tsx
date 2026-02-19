import React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../../api/client";
import { Card, CardContent } from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";

type Level = { id: number; code: string; name: string };
type Group = { id: number; level_id: number; name: string; code: string; is_active?: boolean };

export default function Groups() {
  const qc = useQueryClient();
  const [levelId, setLevelId] = React.useState<number | "">("");
  const [name, setName] = React.useState("");
  const [code, setCode] = React.useState("");

  const [editing, setEditing] = React.useState<Group | null>(null);
  const [eLevelId, setELevelId] = React.useState<number | "">("");
  const [eName, setEName] = React.useState("");
  const [eCode, setECode] = React.useState("");
  const [eActive, setEActive] = React.useState(true);

  const levelsQ = useQuery({
    queryKey: ["admin-levels"],
    queryFn: async () => (await api.get<Level[]>("/admin/levels")).data,
  });

  const groupsQ = useQuery({
    queryKey: ["admin-groups"],
    queryFn: async () => (await api.get<Group[]>("/admin/groups")).data,
  });

  const createMut = useMutation({
    mutationFn: async () =>
      (await api.post("/admin/groups", {
        level_id: Number(levelId),
        name: name.trim(),
        code: code.trim(),
        is_active: true,
      })).data,
    onSuccess: () => {
      setLevelId(""); setName(""); setCode("");
      qc.invalidateQueries({ queryKey: ["admin-groups"] });
    },
  });

  const updateMut = useMutation({
    mutationFn: async () => {
      if (!editing) return;
      return (await api.put(`/admin/groups/${editing.id}`, {
        level_id: Number(eLevelId),
        name: eName.trim(),
        code: eCode.trim(),
        is_active: eActive,
      })).data;
    },
    onSuccess: () => {
      setEditing(null);
      qc.invalidateQueries({ queryKey: ["admin-groups"] });
    },
  });

  const deleteMut = useMutation({
    mutationFn: async (id: number) => (await api.delete(`/admin/groups/${id}`)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-groups"] }),
  });

  const levels = levelsQ.data ?? [];
  const groups = groupsQ.data ?? [];

  const levelLabel = (id: number) => {
    const l = levels.find((x) => x.id === id);
    return l ? `${l.code}` : `#${id}`;
  };

  return (
    <div className="p-6 space-y-4">
      <div className="text-xl font-semibold">Groupes</div>

      <Card>
        <CardContent className="p-4 grid grid-cols-1 md:grid-cols-5 gap-2">
          <select
            className="h-10 rounded-md border px-3"
            value={levelId}
            onChange={(e) => setLevelId(e.target.value ? Number(e.target.value) : "")}
          >
            <option value="">Choisir niveau</option>
            {levels.map((l) => (
              <option key={l.id} value={l.id}>
                {l.code} — {l.name}
              </option>
            ))}
          </select>
          <Input placeholder="Nom (ex: Groupe 1)" value={name} onChange={(e) => setName(e.target.value)} />
          <Input placeholder="Code (ex: 6AC-G1)" value={code} onChange={(e) => setCode(e.target.value)} />
          <div className="md:col-span-2">
            <Button
              onClick={() => createMut.mutate()}
              disabled={!levelId || !name.trim() || !code.trim() || createMut.isPending}
            >
              Ajouter
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="space-y-2">
        {groups.map((g) => (
          <Card key={g.id}>
            <CardContent className="p-4 flex items-center justify-between gap-3">
              {editing?.id === g.id ? (
                <div className="flex-1 grid grid-cols-1 md:grid-cols-6 gap-2">
                  <select
                    className="h-10 rounded-md border px-3"
                    value={eLevelId}
                    onChange={(e) => setELevelId(e.target.value ? Number(e.target.value) : "")}
                  >
                    <option value="">Niveau</option>
                    {levels.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.code}
                      </option>
                    ))}
                  </select>

                  <Input value={eName} onChange={(e) => setEName(e.target.value)} className="md:col-span-2" />
                  <Input value={eCode} onChange={(e) => setECode(e.target.value)} />

                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={eActive}
                      onChange={(e) => setEActive(e.target.checked)}
                    />
                    Actif
                  </label>

                  <div className="flex gap-2">
                    <Button
                      onClick={() => updateMut.mutate()}
                      disabled={!eLevelId || !eName.trim() || !eCode.trim() || updateMut.isPending}
                    >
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
                    <div className="font-semibold">
                      {g.name} — {g.code}
                    </div>
                    <div className="text-sm text-slate-600">
                      Niveau: {levelLabel(g.level_id)} — Statut:{" "}
                      {g.is_active === false ? "INACTIF" : "ACTIF"}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      onClick={() => {
                        setEditing(g);
                        setELevelId(g.level_id);
                        setEName(g.name);
                        setECode(g.code);
                        setEActive(g.is_active !== false);
                      }}
                    >
                      Modifier
                    </Button>
                    <Button
                      variant="destructive"
                      onClick={() => deleteMut.mutate(g.id)}
                      disabled={deleteMut.isPending}
                    >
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
