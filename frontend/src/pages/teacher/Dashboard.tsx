// src/pages/teacher/Dashboard.tsx
import { Link } from "react-router-dom";
import { Card, CardContent } from "../../components/ui/card";

export default function TeacherDashboard() {
  return (
    <div className="p-6 space-y-4">
      <h1 className="text-xl font-semibold">Dashboard Prof</h1>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4 space-y-2">
            <div className="font-medium">Programmer un test</div>
            <div className="text-sm text-slate-600">
              Choisir niveau → matière → unité → groupes → N questions
            </div>
            <Link className="text-sm underline" to="/app/teacher/create-test">
              Ouvrir
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 space-y-2">
            <div className="font-medium">Mes tests</div>
            <div className="text-sm text-slate-600">Lister les tests programmés</div>
            <Link className="text-sm underline" to="/app/teacher/tests">
              Ouvrir
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 space-y-2">
            <div className="font-medium">Tentatives</div>
            <div className="text-sm text-slate-600">Notes + absents + détail</div>
            <Link className="text-sm underline" to="/app/teacher/attempts">
              Ouvrir
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
