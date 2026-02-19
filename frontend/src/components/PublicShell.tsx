// src/components/PublicShell.tsx
import React from "react";
import BrandLogo from "./BrandLogo";

export default function PublicShell({
  children,
  showLogo = true,
}: {
  children: React.ReactNode;
  showLogo?: boolean;
}) {
  return (
    <div className="min-h-screen w-full relative overflow-hidden bg-slate-950">
      {/* ton fond dynamique */}
      <div className="absolute inset-0 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950" />

      <div className="relative min-h-screen flex items-center justify-center p-6">
        <div className="w-full max-w-md">
          {showLogo ? <BrandLogo className="mb-6" size="lg" /> : null}
          {children}
          <div className="mt-5 text-center text-xs text-slate-400">
            © {new Date().getFullYear()} AVEN Academy Lamzibri
          </div>
        </div>
      </div>
    </div>
  );
}
