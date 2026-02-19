import React from "react";
import { Link } from "react-router-dom";
import { Card, CardContent } from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import logo from "../../assets/logo-even.png";

export default function Landing() {
  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <div className="w-full max-w-5xl">
        <Card className="overflow-hidden rounded-3xl shadow-xl border-slate-200">
          <CardContent className="p-0">
            <div className="grid md:grid-cols-2">
              {/* LEFT */}
              <div className="relative bg-gradient-to-br from-indigo-600 via-indigo-700 to-violet-700 text-white p-10 md:p-12">
                {/* soft shapes */}
                <div className="pointer-events-none absolute -top-24 -left-24 h-72 w-72 rounded-full bg-white/10 blur-2xl" />
                <div className="pointer-events-none absolute -bottom-24 -right-24 h-72 w-72 rounded-full bg-white/10 blur-2xl" />

                <div className="relative">
                  <div className="text-sm text-white/85">AVEN Academy — Lamzibri</div>

                  <h1 className="mt-6 text-4xl font-semibold tracking-tight leading-tight">
                    Plateforme de tests{" "}
                    <span className="text-white/85">par unités</span>
                  </h1>

                  {/* ✅ SUPPRIMÉ: le paragraphe “Admin structure…” */}

                  <div className="mt-10 flex flex-col gap-3 sm:flex-row">
                    <Link to="/login" className="w-full sm:w-auto">
                      <Button className="w-full sm:w-auto h-11 px-6">
                        Se connecter
                      </Button>
                    </Link>

                    {/* ✅ Bouton plein (pas transparent) */}
                    <Link to="/register" className="w-full sm:w-auto">
                      <Button
                        className="w-full sm:w-auto h-11 px-6 bg-white text-slate-900 hover:bg-white/90"
                      >
                        Créer compte élève
                      </Button>
                    </Link>
                  </div>

                  <div className="mt-10 text-xs text-white/70">
                    © {new Date().getFullYear()} AVEN Academy Lamzibri
                  </div>
                </div>
              </div>

              {/* RIGHT */}
              <div className="p-10 md:p-12 bg-white flex items-center justify-center">
                <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-slate-50 p-8 flex flex-col items-center justify-center shadow-sm">
                  <div className="rounded-2xl bg-white px-8 py-8 shadow ring-1 ring-black/5">
                    <img
                      src={logo}
                      alt="AVEN Academy"
                      className="h-28 w-auto md:h-32"
                    />
                  </div>

                  {/* ✅ SUPPRIMÉ: “Une interface simple…” + “Tests • Groupes …” */}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
