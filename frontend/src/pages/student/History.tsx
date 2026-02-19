import React from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "../../api/client";
import { Card, CardContent } from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import { Link } from "react-router-dom";

export default function History() {
  const { data, isLoading } = useQuery({
    queryKey: ["student-history"],
    queryFn: async () => (await api.get("/student/history")).data,
  });

  if (isLoading) return <div className="p-6">Loading...</div>;

  return (
    <div className="p-6 space-y-4">
      <div className="text-xl font-semibold">Historique</div>

      <div className="space-y-3">
        {(data ?? []).map((x: any) => (
          <Card key={x.attempt_id}>
            <CardContent>
              <div className="font-semibold">{x.unit_title || `Test ${x.test_id}`}</div>
              <div className="text-sm text-slate-600 mt-1">
                Statut: {x.status} — Score: {x.score ?? "—"}
              </div>

              <div className="mt-3 flex gap-2">
                <Link to={`/app/student/attempts/${x.attempt_id}/result`}>
                  <Button variant="outline">Voir corrigé</Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
