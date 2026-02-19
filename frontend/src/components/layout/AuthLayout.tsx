import BrandLogo from "@/components/BrandLogo";

export default function AuthLayout({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen w-full bg-slate-950 text-slate-50 relative overflow-hidden">
      {/* Background gradient */}
      <div className="absolute inset-0 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950" />

      {/* Animated blobs */}
      <div className="absolute -top-24 -left-24 h-72 w-72 rounded-full bg-rose-500/20 blur-3xl animate-pulse" />
      <div className="absolute top-1/3 -right-24 h-72 w-72 rounded-full bg-sky-500/20 blur-3xl animate-pulse" />
      <div className="absolute -bottom-24 left-1/3 h-72 w-72 rounded-full bg-indigo-500/20 blur-3xl animate-pulse" />

      <div className="relative min-h-screen flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-lg">
          {/* Logo */}
          <BrandLogo className="mb-6" />

          {/* Card */}
          <div className="rounded-2xl border border-white/10 bg-white/5 backdrop-blur-xl shadow-2xl">
            <div className="px-6 sm:px-8 pt-7 pb-4">
              <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">
                {title}
              </h1>
              {subtitle ? (
                <p className="mt-2 text-sm text-slate-300">{subtitle}</p>
              ) : null}
            </div>

            <div className="px-6 sm:px-8 pb-8">{children}</div>
          </div>

          <p className="mt-6 text-center text-xs text-slate-400">
            © {new Date().getFullYear()} AVEN Academy Lamzibri
          </p>
        </div>
      </div>
    </div>
  );
}
