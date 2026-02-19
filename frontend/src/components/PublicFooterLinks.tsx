import React from "react";
import { Link } from "react-router-dom";

export default function PublicFooterLinks({
  variant,
}: {
  variant: "login" | "register" | "landing";
}) {
  return (
    <div className="mt-4 flex flex-col gap-2 text-center text-sm">
      <Link
        to="/"
        className="text-slate-300 hover:text-white underline underline-offset-4"
      >
        ← Retour à l’accueil
      </Link>

      {variant === "login" && (
        <Link
          to="/register"
          className="text-slate-300 hover:text-white underline underline-offset-4"
        >
          Créer un compte élève
        </Link>
      )}

      {variant === "register" && (
        <Link
          to="/login"
          className="text-slate-300 hover:text-white underline underline-offset-4"
        >
          Déjà un compte ? Se connecter
        </Link>
      )}
    </div>
  );
}
