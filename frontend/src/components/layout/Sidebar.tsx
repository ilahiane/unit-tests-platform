import React from "react";
import { NavLink } from "react-router-dom";
import { api } from "../../api/client";
import { getTokens, clearTokens } from "../../api/auth";
import BrandLogo from "../BrandLogo";

type Role = "ADMIN" | "TEACHER" | "STUDENT";
type Me = { role: Role; full_name: string };

function decodeJwtPayload(token: string): any {
  try {
    const part = token.split(".")[1];
    const base64 = part.replace(/-/g, "+").replace(/_/g, "/");
    const json = decodeURIComponent(
      atob(base64)
        .split("")
        .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
        .join("")
    );
    return JSON.parse(json);
  } catch {
    return null;
  }
}

async function loadMe(): Promise<Me | null> {
  const t = getTokens();
  if (!t?.access_token) return null;

  const payload = decodeJwtPayload(t.access_token);
  const role = payload?.role as Role | undefined;

  try {
    if (role === "ADMIN") {
      const { data } = await api.get("/admin/me");
      return data as Me;
    }
    if (role === "TEACHER") {
      const { data } = await api.get("/teacher/me");
      return data as Me;
    }
    const { data } = await api.get("/student/me");
    return data as Me;
  } catch {
    clearTokens();
    return null;
  }
}

export default function Sidebar() {
  const [me, setMe] = React.useState<Me | null>(null);

  React.useEffect(() => {
    loadMe().then(setMe);
  }, []);

  const link = (to: string, label: string) => (
    <NavLink
      to={to}
      className={({ isActive }) =>
        `block rounded-xl px-3 py-2 text-sm transition ${
          isActive ? "bg-slate-900 text-white" : "text-slate-700 hover:bg-slate-100"
        }`
      }
    >
      {label}
    </NavLink>
  );

  return (
    <aside className="w-64 bg-white border-r border-slate-200 min-h-screen p-4">
      {/* Header dynamique avec logo */}
      <div className="rounded-2xl p-3 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white shadow-sm">
        <div className="flex items-center gap-3">
          <div className="bg-white/10 rounded-xl p-2">
            <BrandLogo className="h-8" />
          </div>
          <div className="min-w-0">
            <div className="font-semibold leading-tight">Aven Academy</div>
            <div className="text-xs text-white/70 truncate">
              {me?.full_name ?? "—"}
            </div>
          </div>
        </div>
      </div>

      <div className="mt-6 space-y-2">
        {me?.role === "STUDENT" && (
          <>
            {link("/app/student", "Dashboard")}
            {link("/app/student/history", "Historique")}
          </>
        )}

        {(me?.role === "TEACHER" || me?.role === "ADMIN") && (
          <>
            {link("/app/teacher", "Dashboard Prof")}
            {link("/app/teacher/tests", "Tests")}
            {link("/app/teacher/tests/create", "Créer un test")}
          </>
        )}

        {me?.role === "ADMIN" && (
          <>
            <div className="pt-2 text-xs font-semibold text-slate-500">Admin</div>
            {link("/app/admin", "Dashboard Admin")}
            {link("/app/admin/levels", "Niveaux")}
            {link("/app/admin/groups", "Groupes")}
            {link("/app/admin/subjects", "Matières")}
            {link("/app/admin/units", "Unités")}
            {link("/app/admin/questions", "Questions")}
            {link("/app/admin/users", "Utilisateurs")}
            {link("/app/admin/analytics", "Analytics")}
          </>
        )}
      </div>
    </aside>
  );
}
