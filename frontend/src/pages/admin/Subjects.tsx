import React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../../api/client";
import { Card, CardContent } from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";

type Subject = { id: number; name: string };

export default function Subjects() {
  const qc = useQueryClient();
  const [name, setName] = React.useState("");
  const [editing, setEditing] = React.useState<Subject | null>(null);
  const [editName, setEditName] = React.useState("");

  const { data, isLoading, error } = useQuery({
    queryKey: ["admin-subjects"],
    queryFn: async () => (await api.get<Subject[]>("/admin/subjects")).data,
  });

  const createMut = useMutation({
    mutationFn: async () => {
      const payload = { name: name.trim() };
      return (await api.post("/admin/subjects", payload)).data;
    },
    onSuccess: () => {
      setName("");
      qc.invalidateQueries({ queryKey: ["admin-subjects"] });
    },
  });

  const updateMut = useMutation({
    mutationFn: async () => {
      if (!editing) return;
      const payload = { name: editName.trim() };
      return (await api.put(`/admin/subjects/${editing.id}`, payload)).data;
    },
    onSuccess: () => {
      setEditing(null);
      setEditName("");
      qc.invalidateQueries({ queryKey: ["admin-subjects"] });
    },
  });

  const deleteMut = useMutation({
    mutationFn: async (id: number) => (await api.delete(`/admin/subjects/${id}`)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-subjects"] }),
  });

  return (
    <div className="p-6 space-y-4">
      <div className="text-xl font-semibold">Matières (Subjects)</div>

      <Card>
        <CardContent className="p-4 flex gap-2">
          <Input
            placeholder="Nouvelle matière (ex: Français)"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <Button
            onClick={() => createMut.mutate()}
            disabled={!name.trim() || createMut.isPending}
          >
            Ajouter
          </Button>
        </CardContent>
      </Card>

      {isLoading && <div>Chargement...</div>}
      {error && <div className="text-red-600">Erreur chargement matières</div>}

      <div className="space-y-2">
        {(data ?? []).map((s) => (
          <Card key={s.id}>
            <CardContent className="p-4 flex items-center justify-between gap-3">
              {editing?.id === s.id ? (
                <div className="flex-1 flex gap-2">
                  <Input value={editName} onChange={(e) => setEditName(e.target.value)} />
                  <Button
                    onClick={() => updateMut.mutate()}
                    disabled={!editName.trim() || updateMut.isPending}
                  >
                    Enregistrer
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setEditing(null);
                      setEditName("");
                    }}
                  >
                    Annuler
                  </Button>
                </div>
              ) : (
                <>
                  <div className="font-medium">{s.name}</div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      onClick={() => {
                        setEditing(s);
                        setEditName(s.name);
                      }}
                    >
                      Modifier
                    </Button>
                    <Button
                      variant="destructive"
                      onClick={() => deleteMut.mutate(s.id)}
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
