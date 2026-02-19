import { z } from "zod";

/**
 * Messages Zod simples en français
 * (tu peux enrichir plus tard)
 */
export const zMessages = {
  required: "Champ obligatoire",
  email: "Email invalide",
  min: (n: number) => `Minimum ${n} caractères`,
};

export const emailSchema = z
  .string({ required_error: zMessages.required })
  .trim()
  .email(zMessages.email);

export const passwordSchema = z
  .string({ required_error: zMessages.required })
  .min(6, zMessages.min(6));

export function parseOrErrors<T>(schema: z.ZodType<T>, values: unknown) {
  const r = schema.safeParse(values);
  if (r.success) return { ok: true as const, data: r.data, errors: {} as Record<string, string> };

  const errors: Record<string, string> = {};
  for (const issue of r.error.issues) {
    const key = issue.path?.[0] ? String(issue.path[0]) : "form";
    if (!errors[key]) errors[key] = issue.message;
  }
  return { ok: false as const, data: null, errors };
}
