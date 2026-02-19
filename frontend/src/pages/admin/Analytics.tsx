import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api } from "../../api/client";
import { Card, CardContent } from "../../components/ui/card";

type Analytics = {
  kpis: { attempts_total: number; attempts_submitted: number; avg_score: number };
};

export default function DashboardAdmin() {
  const { data } = useQuery({
    queryKey: ["admin-analytics"],
    queryFn: async () => (await api.get<Analytics>("/admin/analytics")).data,
  });

  const k = data?.kpis;

  const items = [
    { to: "/app/admin/levels", label: "Niveaux" },
    { to: "/app/admin/groups", label: "Groupes" },
    { to: "/app/admin/subjects", label: "Matières" },
    { to: "/app/admin/units", label: "Unités" },
    { to: "/app/admin/questions", label: "Questions" },
    { to: "/app/admin/users", label: "Utilisateurs" },
    { to: "/app/admin/analytics", label: "Analytics" },
  ];

  return (
    <div className="p-6 space-y-4">
      <div className="text-xl font-semibold">Dashboard Admin</div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <Card><CardContent className="p-4">
          <div className="text-sm text-slate-600">Tentatives</div>
          <div className="text-2xl font-bold">{k?.attempts_total ?? 0}</div>
        </CardContent></Card>
        <Card><CardContent className="p-4">
          <div className="text-sm text-slate-600">Soumises</div>
          <div className="text-2xl font-bold">{k?.attempts_submitted ?? 0}</div>
        </CardContent></Card>
        <Card><CardContent className="p-4">
          <div className="text-sm text-slate-600">Moyenne (/20)</div>
          <div className="text-2xl font-bold">{k?.avg_score ?? 0}</div>
        </CardContent></Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {items.map((it) => (
          <Link key={it.to} to={it.to}>
            <Card className="hover:shadow-md transition">
              <CardContent className="p-4 font-medium">{it.label}</CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
