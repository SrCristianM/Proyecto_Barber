import { motion, useReducedMotion } from "motion/react";

const EDITORIAL_EASE = [0.22, 1, 0.36, 1];

export default function AuthHeader({ subtitle }) {
  const shouldReduceMotion = useReducedMotion();

  return (
    <div className="flex flex-col items-center text-center mb-7">
      {/* Architectural Crest with Flanking Brass Hairlines */}
      <motion.div
        initial={shouldReduceMotion ? false : { opacity: 0, transform: "translateY(8px)" }}
        animate={{ opacity: 1, transform: "translateY(0px)" }}
        transition={{ duration: 0.48, ease: EDITORIAL_EASE }}
        className="flex items-center gap-4 mb-4"
      >
        <span
          aria-hidden="true"
          className="w-10 sm:w-14 h-[1px] bg-gradient-to-r from-transparent to-[#C9A24A]/50"
        />

        <div className="relative rounded-2xl p-[1px] bg-gradient-to-b from-[#DFBC6A]/55 via-[#C9A24A]/25 to-[#F5F2EB]/10 shadow-[0_14px_34px_rgba(0,0,0,0.65),0_0_28px_rgba(201,162,74,0.14)]">
          <div className="rounded-[15px] bg-[#09090B] px-2.5 py-2 flex items-center justify-center">
            <img
              src="/logo.png"
              alt="Tu Turno Barbería"
              className="h-14 w-auto object-contain select-none"
            />
          </div>
        </div>

        <span
          aria-hidden="true"
          className="w-10 sm:w-14 h-[1px] bg-gradient-to-l from-transparent to-[#C9A24A]/50"
        />
      </motion.div>

      {/* Editorial Display Title */}
      <h1 className="font-editorial-serif text-[2rem] sm:text-[2.35rem] leading-[1.04] font-semibold text-[#F5F2EB] tracking-[-0.02em] overflow-hidden pb-0.5">
        <motion.span
          initial={shouldReduceMotion ? false : { transform: "translateY(105%)" }}
          animate={{ transform: "translateY(0%)" }}
          transition={{ duration: 0.62, delay: 0.06, ease: EDITORIAL_EASE }}
          className="inline-block"
        >
          Tu Turno{" "}
          <span className="italic font-medium text-[#DFBC6A]">Barbería</span>
        </motion.span>
      </h1>

      {subtitle && (
        <motion.p
          initial={shouldReduceMotion ? false : { opacity: 0, transform: "translateY(6px)" }}
          animate={{ opacity: 1, transform: "translateY(0px)" }}
          transition={{ duration: 0.48, delay: 0.14, ease: EDITORIAL_EASE }}
          className="text-xs sm:text-[0.82rem] text-[#A19B90] font-normal mt-1.5 max-w-sm leading-relaxed"
        >
          {subtitle}
        </motion.p>
      )}
    </div>
  );
}
