import React from "react";
import Topbar from "./Topbar";
import BrandLogo from "../BrandLogo"; // ✅ AU LIEU DE ../BrandLogo


export default function AppTopbar() {
  return (
    <div className="sticky top-0 z-40 border-b bg-white/80 backdrop-blur">
      <div className="px-6 py-3 flex items-center justify-between gap-4">
        {/* Logo + nom */}
        <div className="flex items-center gap-3">
          <BrandLogo className="h-9" />
          <div className="leading-tight">
            <div className="font-semibold text-slate-900">AVEN Academy</div>
            <div className="text-xs text-slate-500">Lamzibri</div>
          </div>
        </div>

        {/* Ton topbar actuel (profil, logout, etc.) */}
        <Topbar />
      </div>
    </div>
  );
}
