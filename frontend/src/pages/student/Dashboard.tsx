import React from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "../../api/client";
import { Card, CardContent } from "../../components/ui/card";
import { Link } from "react-router-dom";
import { Button } from "../../components/ui/button";

export default function StudentDashboard() {
  const { data, isLoading } = useQuery({
    queryKey: ["student-available-tests"],
    queryFn: async () => (await api.get("/student/tests/available")).data,
  });

  return (
    <div className="space-y-4">
      <div className="text-xl font-semibold">Élève — Tests disponibles</div>
      {isLoading && <div>Loading...</div>}

      <div className="grid md:grid-cols-2 gap-4">
        {(data ?? []).map((t: any) => (
          <Card key={t.id}>
            <CardContent>
              {/* ✅ Afficher le nom du test saisi par le prof */}
              <div className="font-semibold">
                {t.title || t.unit_title || `Test ${t.id}`}
              </div>

              {/* ✅ Afficher aussi le chapitre en petit (optionnel mais utile) */}
              {t.unit_title && (
                <div className="text-xs text-slate-500 mt-1">
                  {t.unit_title}
                </div>
              )}

              <div className="text-sm text-slate-600 mt-1">
                Questions: {t.n_questions}
              </div>

              <Link to={`/app/student/tests/${t.id}`} className="inline-block mt-4">
                <Button>Démarrer / Reprendre</Button>
              </Link>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="pt-2">
        <Link to="/app/student/history">
          <Button variant="outline">Voir historique</Button>
        </Link>
      </div>
    </div>
  );
}
