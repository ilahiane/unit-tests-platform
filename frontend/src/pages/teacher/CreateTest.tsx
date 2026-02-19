// src/pages/teacher/CreateTest.tsx
import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { myLevels, mySubjects, myGroups, myUnits, createTest } from "../../api/teacher";
import { Button } from "../../components/ui/button";
import { Card, CardContent } from "../../components/ui/card";
import { Input } from "../../components/ui/input";

const Schema = z.object({
  title: z.string().trim().min(1, "Donne un nom au test.").max(120).default("Test"),
  level_id: z.coerce.number().int().positive(),
  subject_id: z.coerce.number().int().positive(),
  unit_id: z.coerce.number().int().positive(),
  n_questions: z.coerce.number().int().min(1).max(200).default(20),

  // ✅ datetime-local => string ("" si vide)
  open_at: z.string().optional().default(""),
  close_at: z.string().optional().default(""),

  is_active: z.boolean().default(true),
});

type FormInput = z.input<typeof Schema>;
type FormOutput = z.output<typeof Schema>;

function toISO(dtLocal: string | null | undefined) {
  if (!dtLocal) return null;
  const s = String(dtLocal).trim();
  if (!s) return null;

  // dtLocal format: "YYYY-MM-DDTHH:mm"
  const d = new Date(s);
  return Number.isFinite(d.getTime()) ? d.toISOString() : null;
}

export default function CreateTest() {
  const [selectedGroups, setSelectedGroups] = useState<number[]>([]);

  const form = useForm<FormInput>({
    resolver: zodResolver(Schema),
    defaultValues: {
      title: "Test",
      level_id: undefined as any,
      subject_id: undefined as any,
      unit_id: undefined as any,
      n_questions: 20,
      is_active: true,
      open_at: "",   // ✅
      close_at: "",  // ✅
    },
    mode: "onChange",
  });

  const levelId = form.watch("level_id");
  const subjectId = form.watch("subject_id");
  const unitId = form.watch("unit_id");

  const qLevels = useQuery({ queryKey: ["t.myLevels"], queryFn: myLevels });

  const qSubjects = useQuery({
    queryKey: ["t.mySubjects", levelId || null],
    queryFn: () => mySubjects(levelId || undefined),
    enabled: !!levelId,
  });

  const qGroups = useQuery({
    queryKey: ["t.myGroups", levelId || null, subjectId || null],
    queryFn: () => myGroups(levelId as number, subjectId as number),
    enabled: !!levelId && !!subjectId,
  });

  const qUnits = useQuery({
    queryKey: ["t.myUnits", levelId || null, subjectId || null],
    queryFn: () => myUnits(levelId as number, subjectId as number),
    enabled: !!levelId && !!subjectId,
  });

  // reset quand level/subject change
  useEffect(() => {
    setSelectedGroups([]);
    form.setValue("unit_id", undefined as any, { shouldValidate: true });
  }, [levelId, subjectId]);

  const groups = qGroups.data ?? [];
  const units = qUnits.data ?? [];

  const groupsByName = useMemo(
    () => [...groups].sort((a, b) => (a.name || "").localeCompare(b.name || "")),
    [groups]
  );

  const mut = useMutation({
    mutationFn: async (raw: FormInput) => {
      if (!selectedGroups.length) throw new Error("Sélectionne au moins un groupe.");

      const v: FormOutput = Schema.parse(raw);

      return createTest({
        title: v.title,
        unit_id: v.unit_id,
        group_ids: selectedGroups,
        n_questions: v.n_questions,
        open_at: toISO(v.open_at),
        close_at: toISO(v.close_at),
        is_active: v.is_active,
      });
    },
  });

  const errorMsg =
    (mut.error as any)?.message ||
    (mut.error as any)?.response?.data?.detail?.message ||
    (mut.error as any)?.response?.data?.detail ||
    "";

  const canSubmit =
    !!form.watch("title")?.trim() &&
    !!levelId &&
    !!subjectId &&
    !!unitId &&
    selectedGroups.length > 0 &&
    !mut.isPending;

  return (
    <div className="p-6 space-y-4">
      <h1 className="text-xl font-semibold">Programmer un test</h1>

      <Card>
        <CardContent className="p-4 space-y-4">
          {/* TITLE */}
          <div className="space-y-1">
            <div className="text-sm font-medium">Nom du test</div>
            <Input placeholder="Ex: Chapitre 1 — Grammaire (Semaine 1)" {...form.register("title")} />
            <div className="text-xs text-slate-600">Max 120 caractères.</div>
          </div>

          {/* LEVEL */}
          <div className="space-y-1">
            <div className="text-sm font-medium">Niveau</div>
            <select
              className="w-full h-10 rounded-xl border px-3"
              value={levelId || ""}
              onChange={(e) =>
                form.setValue("level_id", e.target.value ? Number(e.target.value) : (undefined as any), {
                  shouldValidate: true,
                })
              }
            >
              <option value="">— choisir —</option>
              {(qLevels.data ?? []).map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name} ({l.code})
                </option>
              ))}
            </select>
          </div>

          {/* SUBJECT */}
          <div className="space-y-1">
            <div className="text-sm font-medium">Matière</div>
            <select
              className="w-full h-10 rounded-xl border px-3"
              value={subjectId || ""}
              onChange={(e) =>
                form.setValue("subject_id", e.target.value ? Number(e.target.value) : (undefined as any), {
                  shouldValidate: true,
                })
              }
              disabled={!levelId || qSubjects.isLoading}
            >
              <option value="">— choisir —</option>
              {(qSubjects.data ?? []).map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          {/* UNIT */}
          <div className="space-y-1">
            <div className="text-sm font-medium">Chapitre / Unité</div>
            <select
              className="w-full h-10 rounded-xl border px-3"
              value={unitId || ""}
              onChange={(e) =>
                form.setValue("unit_id", e.target.value ? Number(e.target.value) : (undefined as any), {
                  shouldValidate: true,
                })
              }
              disabled={!levelId || !subjectId || qUnits.isLoading}
            >
              <option value="">— choisir —</option>
              {units.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.order_index}. {u.title}
                </option>
              ))}
            </select>
            <div className="text-xs text-slate-600">(Filtré par niveau + matière)</div>
          </div>

          {/* GROUPS */}
          <div className="space-y-2">
            <div className="text-sm font-medium">Groupes concernés</div>
            <div className="rounded-xl border p-3 space-y-2">
              {qGroups.isLoading && <div className="text-sm text-slate-600">Chargement…</div>}
              {!qGroups.isLoading && !groupsByName.length && (
                <div className="text-sm text-slate-600">
                  Aucun groupe disponible (vérifie teacher_assignments / groups / level).
                </div>
              )}

              {groupsByName.map((g) => {
                const checked = selectedGroups.includes(g.id);
                return (
                  <label key={g.id} className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) => {
                        setSelectedGroups((prev) =>
                          e.target.checked ? [...prev, g.id] : prev.filter((x) => x !== g.id)
                        );
                      }}
                    />
                    <span>
                      {g.name} ({g.code})
                    </span>
                  </label>
                );
              })}

              {!!groupsByName.length && (
                <div className="pt-2 flex gap-2">
                  <Button
                    variant="outline"
                    type="button"
                    onClick={() => setSelectedGroups(groupsByName.map((g) => g.id))}
                  >
                    Tout sélectionner
                  </Button>
                  <Button variant="outline" type="button" onClick={() => setSelectedGroups([])}>
                    Vider
                  </Button>
                </div>
              )}
            </div>
          </div>

          {/* N + WINDOW */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="space-y-1">
              <div className="text-sm font-medium">Nombre de questions (N)</div>
              <Input type="number" min={1} max={200} {...form.register("n_questions")} />
            </div>

            <div className="space-y-1">
              <div className="text-sm font-medium">Ouverture (optionnel)</div>
              <Input type="datetime-local" {...form.register("open_at")} />
            </div>

            <div className="space-y-1">
              <div className="text-sm font-medium">Fermeture (optionnel)</div>
              <Input type="datetime-local" {...form.register("close_at")} />
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={!!form.watch("is_active")}
              onChange={(e) => form.setValue("is_active", e.target.checked, { shouldValidate: true })}
            />
            Test actif
          </label>

          {errorMsg ? <div className="text-sm text-red-600">{errorMsg}</div> : null}

          <div className="flex gap-2">
            <Button onClick={form.handleSubmit((v) => mut.mutate(v))} disabled={!canSubmit}>
              {mut.isPending ? "Création..." : "Programmer le test"}
            </Button>

            <Button
              variant="outline"
              type="button"
              onClick={() => {
                form.reset({
                  title: "Test",
                  level_id: undefined as any,
                  subject_id: undefined as any,
                  unit_id: undefined as any,
                  n_questions: 20,
                  is_active: true,
                  open_at: "",
                  close_at: "",
                });
                setSelectedGroups([]);
              }}
            >
              Réinitialiser
            </Button>
          </div>

          {mut.isSuccess ? (
            <div className="text-sm text-green-700">✅ Test créé (ID: {(mut.data as any)?.id})</div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
