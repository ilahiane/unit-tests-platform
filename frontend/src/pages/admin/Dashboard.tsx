import React from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api } from "../../api/client";
import { Card, CardContent } from "../../components/ui/card";
import { Button } from "../../components/ui/button";

export default function AdminDashboard() {
  const { data, isLoading } = useQuery({
    queryKey: ["admin-analytics-kpis"],
    queryFn: async () => (await api.get("/admin/analytics")).data,
  });

  const kpis = data?.kpis ?? null;

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-2xl font-semibold">Admin</div>
          <div className="text-sm text-slate-600">Gestion + supervision globale</div>
        </div>
        <Link to="/app/admin/analytics">
          <Button variant="outline">Voir analytics</Button>
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <Card>
          <CardContent className="p-4">
            <div className="text-sm text-slate-600">Tentatives</div>
            <div className="text-2xl font-semibold">
              {isLoading ? "…" : String(kpis?.attempts_total ?? "—")}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-sm text-slate-600">Soumises</div>
            <div className="text-2xl font-semibold">
              {isLoading ? "…" : String(kpis?.attempts_submitted ?? "—")}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-sm text-slate-600">Moyenne</div>
            <div className="text-2xl font-semibold">
              {isLoading ? "…" : String(kpis?.avg_score ?? "—")} / 20
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <Card>
          <CardContent className="p-4 space-y-2">
            <div className="font-semibold">Structure</div>
            <div className="flex gap-2 flex-wrap">
              <Link to="/app/admin/levels"><Button variant="outline">Niveaux</Button></Link>
              <Link to="/app/admin/groups"><Button variant="outline">Groupes</Button></Link>
              <Link to="/app/admin/subjects"><Button variant="outline">Matières</Button></Link>
              <Link to="/app/admin/units"><Button variant="outline">Unités</Button></Link>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 space-y-2">
            <div className="font-semibold">Contenu</div>
            <div className="flex gap-2 flex-wrap">
              <Link to="/app/admin/questions"><Button variant="outline">Questions</Button></Link>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 space-y-2">
            <div className="font-semibold">Utilisateurs</div>
            <div className="flex gap-2 flex-wrap">
              <Link to="/app/admin/users"><Button variant="outline">Élèves & Prof</Button></Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
