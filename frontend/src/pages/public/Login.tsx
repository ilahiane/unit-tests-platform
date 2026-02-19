import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { api } from "../../api/client";
import { setTokens } from "../../api/auth";
import { Card, CardContent } from "../../components/ui/card";
import { Input } from "../../components/ui/input";
import { Button } from "../../components/ui/button";
import logo from "../../assets/logo-even.png";

const schema = z.object({
  email: z.string().email("Email invalide"),
  password: z.string().min(3, "Mot de passe trop court"),
});
type Form = z.infer<typeof schema>;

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

function extractErr(e: any): string {
  const detail = e?.response?.data?.detail;
  if (typeof detail === "string") return detail;
  if (detail?.message) return detail.message;
  if (e?.response?.data?.message) return e.response.data.message;
  if (e?.message) return e.message;
  return "Login failed";
}

export default function Login() {
  const nav = useNavigate();
  const [err, setErr] = React.useState<string>("");

  const {
    register,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<Form>({ resolver: zodResolver(schema) });

  const onSubmit = async (v: Form) => {
    setErr("");
    try {
      const { data } = await api.post("/auth/login", v);
      setTokens(data);

      const payload = decodeJwtPayload(data.access_token);
      const role = payload?.role;

      if (role === "ADMIN") nav("/app/admin", { replace: true });
      else if (role === "TEACHER") nav("/app/teacher", { replace: true });
      else nav("/app/student", { replace: true });
    } catch (e: any) {
      setErr(extractErr(e));
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <div className="w-full max-w-5xl">
        <Card className="overflow-hidden rounded-3xl shadow-xl border-slate-200">
          <CardContent className="p-0">
            <div className="grid md:grid-cols-2">
              {/* LEFT */}
              <div className="relative bg-gradient-to-br from-indigo-600 via-indigo-700 to-violet-700 text-white p-10 md:p-12">
                <div className="pointer-events-none absolute -top-24 -left-24 h-72 w-72 rounded-full bg-white/10 blur-2xl" />
                <div className="pointer-events-none absolute -bottom-24 -right-24 h-72 w-72 rounded-full bg-white/10 blur-2xl" />

                <div className="relative">
                  <div className="inline-flex items-center rounded-2xl bg-white/95 px-4 py-3 shadow">
                    <img src={logo} alt="AVEN Academy" className="h-12 w-auto" />
                  </div>

                  <h1 className="mt-10 text-4xl font-semibold tracking-tight">Connexion</h1>
                  <p className="mt-4 text-white/85 leading-relaxed">
                    Connectez-vous pour accéder à votre espace.
                  </p>

                  {/* ✅ (retiré) Retour à l’accueil */}
                  {/* Si tu veux le remettre : je te le remets facilement */}
                </div>
              </div>

              {/* RIGHT */}
              <div className="p-10 md:p-12 bg-white">
                <div className="max-w-sm mx-auto">
                  <div className="text-2xl font-semibold text-slate-900">Se connecter</div>
                  <div className="mt-2 text-sm text-slate-500">
                    Entrez votre email et votre mot de passe.
                  </div>

                  <form className="mt-6 space-y-4" onSubmit={handleSubmit(onSubmit)}>
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-slate-700">Email</label>
                      <Input
                        placeholder="ex: teacher@exemple.com"
                        {...register("email")}
                        className="h-11"
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-medium text-slate-700">Mot de passe</label>
                      <Input
                        placeholder="••••••••"
                        type="password"
                        {...register("password")}
                        className="h-11"
                      />
                    </div>

                    {err && <div className="text-sm text-red-600">{err}</div>}

                    <Button type="submit" disabled={isSubmitting} className="w-full h-11">
                      {isSubmitting ? "..." : "Se connecter"}
                    </Button>

                    {/* ✅ bouton clair pour créer compte élève */}
                    <Link to="/register" className="block">
                      <Button
                        type="button"
                        variant="outline"
                        className="w-full h-11 border-slate-300 text-slate-900 hover:bg-slate-50"
                      >
                        Créer un compte élève
                      </Button>
                    </Link>

                    {/* optionnel: petit texte en dessous */}
                    <div className="text-center text-xs text-slate-500">
                      Vous êtes élève ? Créez un compte pour accéder aux tests.
                    </div>
                  </form>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* ✅ si tu veux enlever ce footer aussi, dis-moi */}
        <div className="mt-6 text-center text-xs text-slate-500">
          © {new Date().getFullYear()} AVEN Academy Lamzibri
        </div>
      </div>
    </div>
  );
}
