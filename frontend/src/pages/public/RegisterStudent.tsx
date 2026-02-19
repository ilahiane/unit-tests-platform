// src/pages/public/RegisterStudent.tsx
import React from "react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { api } from "../../api/client";
import { setTokens } from "../../api/auth";
import { Card, CardContent } from "../../components/ui/card";
import { Input } from "../../components/ui/input";
import { Button } from "../../components/ui/button";
import PublicShell from "../../components/PublicShell";
import PublicFooterLinks from "../../components/PublicFooterLinks";

type Level = { id: number; name: string };
type Group = { id: number; name: string; level_id?: number | null };

const schema = z.object({
  full_name: z.string().min(2, "Nom trop court"),
  email: z.string().email("Email invalide"),
  password: z.string().min(4, "Mot de passe trop court"),
  level_id: z.coerce.number().int().positive("Choisis un niveau"),
  group_id: z.coerce.number().int().positive("Choisis un groupe"),
});

type Form = z.infer<typeof schema>;

function extractErr(e: any): string {
  const detail = e?.response?.data?.detail;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) return detail.map((x) => x?.msg).filter(Boolean).join(" | ");
  if (detail?.message) return detail.message;
  if (e?.response?.data?.message) return e.response.data.message;
  if (e?.message) return e.message;
  return "Request failed";
}

export default function RegisterStudent() {
  const nav = useNavigate();
  const [err, setErr] = React.useState("");

  const [levels, setLevels] = React.useState<Level[]>([]);
  const [groups, setGroups] = React.useState<Group[]>([]);
  const [loadingLevels, setLoadingLevels] = React.useState(true);
  const [loadingGroups, setLoadingGroups] = React.useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { isSubmitting },
  } = useForm<Form>({
    resolver: zodResolver(schema),
    defaultValues: { level_id: 0, group_id: 0 },
  });

  const levelId = watch("level_id");

  // 1) Load levels
  React.useEffect(() => {
    (async () => {
      setErr("");
      try {
        const { data } = await api.get("/student/public/levels");
        setLevels(Array.isArray(data) ? data : []);
      } catch (e: any) {
        setErr("Impossible de charger les niveaux: " + extractErr(e));
      } finally {
        setLoadingLevels(false);
      }
    })();
  }, []);

  // 2) Load groups when level changes
  React.useEffect(() => {
    if (!levelId || Number(levelId) <= 0) {
      setGroups([]);
      setValue("group_id", 0);
      return;
    }

    (async () => {
      setErr("");
      setLoadingGroups(true);
      setValue("group_id", 0);
      try {
        const { data } = await api.get("/student/public/groups", {
          params: { level_id: Number(levelId) },
        });
        setGroups(Array.isArray(data) ? data : []);
      } catch (e: any) {
        setErr("Impossible de charger les groupes: " + extractErr(e));
        setGroups([]);
      } finally {
        setLoadingGroups(false);
      }
    })();
  }, [levelId, setValue]);

  const onSubmit = async (v: Form) => {
    setErr("");
    try {
      // backend: POST /student/register (full_name, email, password, group_id)
      const payload = {
        full_name: v.full_name,
        email: v.email,
        password: v.password,
        group_id: v.group_id,
      };

      const { data } = await api.post("/student/register", payload);

      // doit contenir: access_token + refresh_token
      setTokens(data);

      nav("/app/student", { replace: true });
    } catch (e: any) {
      setErr(extractErr(e));
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <Card className="w-full max-w-md">
        <CardContent className="p-6">
          <div className="text-xl font-semibold">Inscription élève</div>

          <form className="mt-4 space-y-3" onSubmit={handleSubmit(onSubmit)}>
            <Input placeholder="Nom complet" {...register("full_name")} />
            <Input placeholder="Email" {...register("email")} />
            <Input placeholder="Mot de passe" type="password" {...register("password")} />

            {/* Level */}
            <select
              className="w-full h-10 rounded-md border bg-white px-3 text-sm"
              {...register("level_id")}
              disabled={loadingLevels}
              defaultValue={0}
            >
              <option value={0} disabled>
                {loadingLevels ? "Chargement des niveaux..." : "Choisir un niveau"}
              </option>
              {levels.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>

            {/* Group */}
            <select
              className="w-full h-10 rounded-md border bg-white px-3 text-sm"
              {...register("group_id")}
              disabled={loadingGroups || !levelId || Number(levelId) <= 0}
              defaultValue={0}
            >
              <option value={0} disabled>
                {!levelId || Number(levelId) <= 0
                  ? "Choisir niveau d'abord"
                  : loadingGroups
                  ? "Chargement des groupes..."
                  : "Choisir un groupe"}
              </option>
              {groups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>

            {err && <div className="text-sm text-red-600">{err}</div>}

            <Button type="submit" disabled={isSubmitting} className="w-full">
              {isSubmitting ? "..." : "Créer mon compte"}
            </Button>
          </form>

          <div className="text-xs text-slate-500 mt-4">
            Après inscription, tu es connecté automatiquement et redirigé vers /app/student.
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
