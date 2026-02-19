import React from "react";
import { useNavigate } from "react-router-dom";
import { clearTokens } from "../../api/auth";

export default function Topbar() {
  const nav = useNavigate();
  return (
    <div className="h-14 bg-white border-b border-slate-200 flex items-center justify-between px-6">
      <div className="text-sm text-slate-600">Plateforme de tests par unités</div>
      <button
        className="text-sm px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-100"
        onClick={() => { clearTokens(); nav("/login"); }}
      >
        Se déconnecter
      </button>
    </div>
  );
}
