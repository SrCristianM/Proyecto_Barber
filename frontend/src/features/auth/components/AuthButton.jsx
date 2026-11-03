import { ArrowUpRight, Loader2 } from "lucide-react";

export default function AuthButton({ children, loading = false, disabled = false }) {
  const isDisabled = disabled || loading;

  return (
    <button
      type="submit"
      disabled={isDisabled}
      className="auth-cta-sheen relative group overflow-hidden w-full py-3.5 px-6 rounded-xl bg-[#C9A24A] hover:bg-[#DFBC6A] active:scale-[0.99] text-[#09090B] font-bold text-xs uppercase tracking-[0.16em] shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_14px_34px_rgba(201,162,74,0.24)] hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_18px_40px_rgba(201,162,74,0.36)] transition-[background-color,transform,box-shadow,opacity] duration-150 cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed flex items-center justify-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DFBC6A] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0E0E11]"
    >
      {/* Specular diagonal light sweep on hover */}
      <span
        aria-hidden="true"
        className="auth-cta-sheen-bar pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/35 to-transparent"
      />

      {loading ? (
        <Loader2 className="relative z-10 w-4 h-4 animate-spin text-[#09090B]" />
      ) : null}

      <span className="relative z-10">{children}</span>

      {!loading && (
        <ArrowUpRight className="relative z-10 w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
      )}
    </button>
  );
}
