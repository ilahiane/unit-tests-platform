import * as React from "react";
import { cn } from "../../lib/utils";

type ToastItem = {
  id: string;
  title?: string;
  description?: string;
  variant?: "default" | "success" | "error";
};

type ToastCtx = {
  toast: (t: Omit<ToastItem, "id">) => void;
};

const ToastContext = React.createContext<ToastCtx | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = React.useState<ToastItem[]>([]);

  const toast = (t: Omit<ToastItem, "id">) => {
    const id = crypto.randomUUID?.() ?? String(Date.now() + Math.random());
    const item: ToastItem = { id, ...t };
    setItems((prev) => [item, ...prev].slice(0, 5));
    setTimeout(() => setItems((prev) => prev.filter((x) => x.id !== id)), 3000);
  };

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div className="fixed z-[60] right-4 top-4 space-y-2">
        {items.map((t) => (
          <div
            key={t.id}
            className={cn(
              "w-80 rounded-2xl border border-slate-200 bg-white shadow-lg p-4",
              t.variant === "success" && "border-emerald-200",
              t.variant === "error" && "border-red-200"
            )}
          >
            {t.title && <div className="font-semibold text-sm">{t.title}</div>}
            {t.description && <div className="text-sm text-slate-600 mt-1">{t.description}</div>}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = React.useContext(ToastContext);
  if (!ctx) {
    return {
      toast: (_: any) => {
        // no-op si provider absent
      },
    };
  }
  return ctx;
}
