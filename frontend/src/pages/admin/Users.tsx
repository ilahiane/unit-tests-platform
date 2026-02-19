import React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../../api/client";
import { Card, CardContent } from "../../components/ui/card";
import { Button } from "../../components/ui/button";

type UserRow = {
  id: number;
  full_name: string;
  email: string;
  role: string;
  is_active: boolean;
};

export default function Users() {
  const qc = useQueryClient();
  const [role, setRole] = React.useState<string>("");

  const usersQ = useQuery({
    queryKey: ["admin-users", role],
    queryFn: async () =>
      (await api.get<UserRow[]>("/admin/users", { params: { role: role || undefined } })).data,
  });

  const toggleMut = useMutation({
    mutationFn: async ({ id, is_active }: { id: number; is_active: boolean }) =>
      (await api.put(`/admin/users/${id}/active`, null, { params: { is_active } })).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-users", role] }),
  });

  const users = usersQ.data ?? [];

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="text-xl font-semibold">Utilisateurs</div>
        <select
          className="h-10 rounded-md border px-3"
          value={role}
          onChange={(e) => setRole(e.target.value)}
        >
          <option value="">Tous</option>
          <option value="STUDENT">Élèves</option>
          <option value="TEACHER">Professeurs</option>
          <option value="ADMIN">Admins</option>
        </select>
      </div>

      {usersQ.isLoading && <div>Chargement...</div>}

      <div className="space-y-2">
        {users.map((u) => (
          <Card key={u.id}>
            <CardContent className="p-4 flex items-center justify-between gap-3">
              <div>
                <div className="font-semibold">{u.full_name}</div>
                <div className="text-sm text-slate-600">{u.email} — {u.role}</div>
                <div className="text-sm">
                  Statut:{" "}
                  <b className={u.is_active ? "text-green-600" : "text-red-600"}>
                    {u.is_active ? "ACTIF" : "INACTIF"}
                  </b>
                </div>
              </div>
              <div className="flex gap-2">
                <Button
                  variant={u.is_active ? "destructive" : "default"}
                  onClick={() => toggleMut.mutate({ id: u.id, is_active: !u.is_active })}
                  disabled={toggleMut.isPending}
                >
                  {u.is_active ? "Désactiver" : "Activer"}
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
