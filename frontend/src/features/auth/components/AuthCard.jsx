import { useState, useEffect, useRef } from "react";
import { Link } from "react-router";
import {
  motion,
  AnimatePresence,
  useMotionValue,
  useSpring,
  useMotionTemplate,
  useReducedMotion
} from "motion/react";
import { ArrowLeft, Star, Award } from "lucide-react";
import { ImageWithFallback } from "../../landing/components/figma/ImageWithFallback";
import AuthKineticBackdrop from "./AuthKineticBackdrop";
import {
  getRealReviewsRatingStats,
  getClientAppointments
} from "../../client/services/clientStorageService";
import "../../landing/styles/landingEditorial.css";
import "../styles/authEditorial.css";

const EDITORIAL_EASE = [0.22, 1, 0.36, 1];

const ATELIER_SHOWCASE_PLATES = [
  {
    src: "https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=1200&q=85",
    alt: "Maestro barbero ejecutando corte de precisión en Tu Turno Atelier",
    chapter: "01 · Sastrería Capilar"
  },
  {
    src: "https://images.unsplash.com/photo-1585747860715-2ba37e788b70?auto=format&fit=crop&w=1200&q=85",
    alt: "Sillas clásicas y arquitectura interior de Tu Turno Barbería",
    chapter: "02 · Estándar de Sala"
  },
  {
    src: "https://images.unsplash.com/photo-1621605815971-fbc98d665033?auto=format&fit=crop&w=1200&q=85",
    alt: "Ritual tradicional de perfilado y navaja libre",
    chapter: "03 · Ritual a Navaja"
  }
];

export default function AuthCard({ children, wide = false, onBack }) {
  const shouldReduceMotion = useReducedMotion();
  const cardRef = useRef(null);
  const [finePointer, setFinePointer] = useState(false);
  const [activePlate, setActivePlate] = useState(0);
  const [serverHealthy, setServerHealthy] = useState(true);

  // Zero-rerender GPU spring coordinates for ambient & card specular light
  const winX = useMotionValue(960);
  const winY = useMotionValue(540);
  const smoothWinX = useSpring(winX, { stiffness: 180, damping: 32, mass: 0.5 });
  const smoothWinY = useSpring(winY, { stiffness: 180, damping: 32, mass: 0.5 });

  const cardX = useMotionValue(320);
  const cardY = useMotionValue(260);
  const smoothCardX = useSpring(cardX, { stiffness: 260, damping: 30, mass: 0.4 });
  const smoothCardY = useSpring(cardY, { stiffness: 260, damping: 30, mass: 0.4 });
  const [cardHovered, setCardHovered] = useState(false);

  const viewportGlow = useMotionTemplate`radial-gradient(680px circle at ${smoothWinX}px ${smoothWinY}px, rgba(201, 162, 74, 0.11), rgba(201, 162, 74, 0.03) 42%, transparent 72%)`;
  const surfaceSheen = useMotionTemplate`radial-gradient(430px circle at ${smoothCardX}px ${smoothCardY}px, rgba(223, 188, 106, 0.095), transparent 68%)`;

  useEffect(() => {
    if (shouldReduceMotion) {
      setFinePointer(false);
      return;
    }
    const mq = window.matchMedia("(hover: hover) and (pointer: fine)");
    if (!mq.matches) return;
    setFinePointer(true);

    const handleMove = (e) => {
      winX.set(e.clientX);
      winY.set(e.clientY);
    };

    window.addEventListener("mousemove", handleMove, { passive: true });
    return () => window.removeEventListener("mousemove", handleMove);
  }, [shouldReduceMotion, winX, winY]);

  // Autonomous crossfade of editorial photography plates (paused under reduced-motion)
  useEffect(() => {
    if (shouldReduceMotion) return undefined;
    const interval = setInterval(() => {
      setActivePlate((prev) => (prev + 1) % ATELIER_SHOWCASE_PLATES.length);
    }, 6800);
    return () => clearInterval(interval);
  }, [shouldReduceMotion]);

  // Sincronización de reputación real y conteo de citas atendidas (existentes y a futuro)
  const [reputationStats, setReputationStats] = useState({
    rating: "5.0",
    reviewCount: 0,
    hasReviews: false,
    citasLabel: "Citas en tiempo real"
  });

  useEffect(() => {
    let isMounted = true;

    const syncReputationData = async () => {
      try {
        const stats = getRealReviewsRatingStats();
        let totalAppointments = 0;

        try {
          const res = await fetch("/api/public/landing", { cache: "no-store" });
          if (res.ok) {
            const json = await res.json();
            totalAppointments = Number(json?.data?.stats?.registeredAppointments || 0);
          }
        } catch {
          const apts = getClientAppointments();
          totalAppointments = apts.filter(
            (a) => !["Cancelada", "Cancelada por Cliente"].includes(a.estado)
          ).length;
        }

        if (isMounted) {
          const label =
            totalAppointments > 0
              ? `+${totalAppointments.toLocaleString()} citas atendidas`
              : "Agenda y citas en tiempo real";

          setReputationStats({
            rating: stats.formattedAverage,
            reviewCount: stats.count,
            hasReviews: stats.hasReviews,
            citasLabel: label
          });
        }
      } catch (err) {
        console.warn("Error sincronizando reputación en AuthCard:", err);
      }
    };

    syncReputationData();

    const handleSync = () => syncReputationData();
    window.addEventListener("storage", handleSync);
    window.addEventListener("barber_data_changed", handleSync);
    window.addEventListener("tu_turno_review_saved", handleSync);

    return () => {
      isMounted = false;
      window.removeEventListener("storage", handleSync);
      window.removeEventListener("barber_data_changed", handleSync);
      window.removeEventListener("tu_turno_review_saved", handleSync);
    };
  }, []);

  // Silent live health check against Backend API
  useEffect(() => {
    let active = true;
    fetch("/api/health", { cache: "no-store" })
      .then((res) => {
        if (active) setServerHealthy(res.ok);
      })
      .catch(() => {
        if (active) setServerHealthy(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleCardMouseMove = (e) => {
    if (!finePointer || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    cardX.set(e.clientX - rect.left);
    cardY.set(e.clientY - rect.top);
    if (!cardHovered) setCardHovered(true);
  };

  const handleCardMouseLeave = () => {
    if (cardHovered) setCardHovered(false);
  };

  const currentPlate = ATELIER_SHOWCASE_PLATES[activePlate];

  return (
    <div className="auth-editorial min-h-screen bg-[#09090B] text-[#F5F2EB] flex items-center justify-center p-4 sm:p-6 lg:p-8 relative overflow-hidden">
      {/* ================================================================= */}
      {/* KINETIC ATELIER BACKDROP (GEOMETRIC ASTROLABES, PRISMS & PULSES)  */}
      {/* ================================================================= */}
      <AuthKineticBackdrop
        smoothWinX={smoothWinX}
        smoothWinY={smoothWinY}
        finePointer={finePointer}
        shouldReduceMotion={shouldReduceMotion}
      />

      {/* Spring-tracked ambient brass aura (fine pointer only, zero React re-renders) */}
      {finePointer && !shouldReduceMotion && (
        <motion.div
          aria-hidden="true"
          style={{ background: viewportGlow }}
          className="pointer-events-none fixed inset-0 z-0"
        />
      )}

      {/* ================================================================= */}
      {/* SPLIT ARCHITECTURAL MONOLITH (12-COL ATELIER LEDGER)              */}
      {/* ================================================================= */}
      <motion.div
        ref={cardRef}
        onMouseMove={handleCardMouseMove}
        onMouseLeave={handleCardMouseLeave}
        initial={
          shouldReduceMotion
            ? { opacity: 0 }
            : { opacity: 0, transform: "translateY(18px) scale(0.985)" }
        }
        animate={
          shouldReduceMotion
            ? { opacity: 1 }
            : { opacity: 1, transform: "translateY(0px) scale(1)" }
        }
        transition={{ duration: 0.62, ease: EDITORIAL_EASE }}
        className={`w-full ${
          wide ? "max-w-5xl" : "max-w-[1020px]"
        } relative z-10 rounded-[24px] p-[1px] overflow-hidden shadow-[0_36px_96px_rgba(0,0,0,0.88)]`}
      >
        {/* Subtle off-main-thread rotating conic brass border sheen */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden rounded-[24px] bg-[#F5F2EB]/12"
        >
          <div className="auth-perimeter-beam opacity-55" />
        </div>

        {/* Inner Architectural Vessel */}
        <div className="relative rounded-[23px] overflow-hidden bg-[#0E0E11] grid grid-cols-1 lg:grid-cols-12">
          {/* Precision Brass Corner Brackets (Atelier Signature) */}
          <span
            aria-hidden="true"
            className="pointer-events-none hidden sm:block absolute top-3.5 left-3.5 w-3.5 h-3.5 border-t border-l border-[#C9A24A]/45 z-30"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none hidden sm:block absolute top-3.5 right-3.5 w-3.5 h-3.5 border-t border-r border-[#C9A24A]/45 z-30"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none hidden sm:block absolute bottom-3.5 left-3.5 w-3.5 h-3.5 border-b border-l border-[#C9A24A]/45 z-30"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none hidden sm:block absolute bottom-3.5 right-3.5 w-3.5 h-3.5 border-b border-r border-[#C9A24A]/45 z-30"
          />

          {/* Cursor-tracked specular surface sheen */}
          {finePointer && !shouldReduceMotion && (
            <motion.div
              aria-hidden="true"
              style={{ background: surfaceSheen }}
              className={`pointer-events-none absolute inset-0 z-30 transition-opacity duration-300 ${
                cardHovered ? "opacity-100" : "opacity-0"
              }`}
            />
          )}

          {/* =============================================================== */}
          {/* LEFT 5 COLUMNS: EDITORIAL ATELIER SHOWCASE                      */}
          {/* =============================================================== */}
          <div className="hidden lg:flex lg:col-span-5 relative flex-col justify-between p-8 xl:p-9 overflow-hidden bg-[#09090B] border-r border-[#F5F2EB]/10 z-10">
            {/* Crossfading High-Contrast Studio Photography Plates */}
            <div aria-hidden="true" className="absolute inset-0 overflow-hidden pointer-events-none">
              <AnimatePresence mode="sync">
                <motion.div
                  key={currentPlate.src}
                  initial={
                    shouldReduceMotion
                      ? { opacity: 0 }
                      : { opacity: 0, transform: "scale(1.06)" }
                  }
                  animate={
                    shouldReduceMotion
                      ? { opacity: 1 }
                      : { opacity: 1, transform: "scale(1)" }
                  }
                  exit={{ opacity: 0 }}
                  transition={{ duration: 1.35, ease: EDITORIAL_EASE }}
                  className="absolute inset-0"
                >
                  <ImageWithFallback
                    src={currentPlate.src}
                    alt={currentPlate.alt}
                    className="w-full h-full object-cover object-center"
                    style={{ filter: "brightness(0.36) contrast(1.12) saturate(0.88)" }}
                  />
                </motion.div>
              </AnimatePresence>

              {/* Editorial dark directional scrims */}
              <div className="absolute inset-0 bg-gradient-to-t from-[#09090B] via-[#09090B]/62 to-[#09090B]/48" />
              <div className="absolute inset-0 bg-gradient-to-r from-[#09090B]/55 via-transparent to-[#09090B]/40" />
              <div className="absolute inset-0 landing-grain-overlay opacity-35" />
            </div>

            {/* Top Navigation + Brand Lockup */}
            <div className="relative z-10">
              <Link
                to="/"
                onClick={(e) => {
                  if (onBack) {
                    onBack(e);
                  } else {
                    document.querySelectorAll('input[type="password"]').forEach((el) => {
                      el.value = "";
                      el.defaultValue = "";
                    });
                  }
                }}
                className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#09090B]/80 backdrop-blur-md border border-[#F5F2EB]/15 text-[0.7rem] font-editorial-mono uppercase tracking-[0.14em] text-[#D6D1C7] hover:text-[#DFBC6A] hover:border-[#C9A24A]/55 transition-[color,border-color,background-color] duration-200 group"
              >
                <ArrowLeft className="w-3.5 h-3.5 text-[#C9A24A] transition-transform duration-200 group-hover:-translate-x-0.5" />
                <span>Volver a la página principal</span>
              </Link>

              <motion.div
                initial={shouldReduceMotion ? false : { opacity: 0, transform: "translateY(10px)" }}
                animate={{ opacity: 1, transform: "translateY(0px)" }}
                transition={{ duration: 0.55, delay: 0.12, ease: EDITORIAL_EASE }}
                className="flex items-center gap-3.5 mt-7"
              >
                <div className="relative overflow-hidden rounded-xl border border-[#C9A24A]/40 bg-[#0D0D10]/90 p-1 shadow-[0_8px_24px_rgba(0,0,0,0.6)] shrink-0">
                  <img
                    src="/logo.png"
                    alt="Tu Turno Barbería"
                    className="h-10 w-auto object-contain"
                  />
                </div>
                <div className="flex flex-col">
                  <span className="font-editorial-serif text-xl font-semibold tracking-[0.07em] text-[#F5F2EB] leading-none">
                    TU TURNO
                  </span>
                  <span className="font-editorial-mono text-[0.58rem] uppercase tracking-[0.26em] text-[#C9A24A] mt-1">
                    Atelier Barbería
                  </span>
                </div>
              </motion.div>
            </div>

            {/* Center Editorial Manifesto Quote (with vertical brass hairline rail) */}
            <div className="relative z-10 my-auto py-8">
              <div className="relative pl-5 border-l border-[#C9A24A]/55">
                <motion.div
                  initial={shouldReduceMotion ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.5, delay: 0.18, ease: EDITORIAL_EASE }}
                  className="font-editorial-mono text-[0.62rem] uppercase tracking-[0.22em] text-[#C9A24A] mb-2.5"
                >
                  {currentPlate.chapter}
                </motion.div>

                <blockquote className="font-editorial-serif text-[1.68rem] xl:text-[1.82rem] leading-[1.1] font-semibold text-[#F5F2EB] tracking-[-0.015em]">
                  <span className="block overflow-hidden pb-0.5">
                    <motion.span
                      initial={shouldReduceMotion ? false : { transform: "translateY(105%)" }}
                      animate={{ transform: "translateY(0%)" }}
                      transition={{ duration: 0.72, delay: 0.14, ease: EDITORIAL_EASE }}
                      className="block"
                    >
                      “El arte del estilo clásico,
                    </motion.span>
                  </span>
                  <span className="block overflow-hidden pb-1">
                    <motion.span
                      initial={shouldReduceMotion ? false : { transform: "translateY(105%)" }}
                      animate={{ transform: "translateY(0%)" }}
                      transition={{ duration: 0.72, delay: 0.24, ease: EDITORIAL_EASE }}
                      className="block italic font-medium text-[#DFBC6A]"
                    >
                      la precisión moderna.”
                    </motion.span>
                  </span>
                </blockquote>

                <motion.p
                  initial={shouldReduceMotion ? false : { opacity: 0, transform: "translateY(8px)" }}
                  animate={{ opacity: 1, transform: "translateY(0px)" }}
                  transition={{ duration: 0.55, delay: 0.34, ease: EDITORIAL_EASE }}
                  className="text-[#A19B90] text-xs leading-relaxed mt-3 max-w-[28ch]"
                >
                  Accede a tu cuenta para gestionar tus turnos, historial de visitas y beneficios del Club VIP.
                </motion.p>
              </div>
            </div>

            {/* Bottom Architectural Reputation & System Status Ledger */}
            <motion.div
              initial={shouldReduceMotion ? false : { opacity: 0, transform: "translateY(12px)" }}
              animate={{ opacity: 1, transform: "translateY(0px)" }}
              transition={{ duration: 0.58, delay: 0.38, ease: EDITORIAL_EASE }}
              className="relative z-10 space-y-2.5"
            >
              <div className="p-3.5 rounded-xl bg-[#0D0D10]/85 backdrop-blur-xl border border-[#F5F2EB]/12 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-[#C9A24A]/15 border border-[#C9A24A]/30 flex items-center justify-center text-[#DFBC6A] shrink-0">
                    <Award className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-[#F5F2EB] text-xs font-semibold">
                      <Star className="w-3.5 h-3.5 fill-[#C9A24A] text-[#C9A24A] shrink-0" />
                      <span className="tabular-nums-editorial">{reputationStats.rating} / 5.0</span>
                      <span className="text-[#DFBC6A] font-medium">
                        {reputationStats.reviewCount > 0
                          ? `(${reputationStats.reviewCount} ${reputationStats.reviewCount === 1 ? "opinión" : "opiniones"})`
                          : "en Reseñas"}
                      </span>
                    </div>
                    <p className="font-editorial-mono text-[0.62rem] text-[#A19B90] mt-0.5 tabular-nums-editorial">
                      {reputationStats.citasLabel}
                    </p>
                  </div>
                </div>

                {/* Passive 3-plate editorial progress indicator */}
                <div aria-hidden="true" className="flex items-center gap-1 shrink-0">
                  {ATELIER_SHOWCASE_PLATES.map((plate, idx) => {
                    const isCurrent = idx === activePlate;
                    return (
                      <div
                        key={plate.chapter}
                        className="w-4 h-[2px] rounded-full bg-[#F5F2EB]/15 overflow-hidden"
                      >
                        {isCurrent && (
                          <div
                            key={`${activePlate}-bar`}
                            className="h-full w-full bg-[#C9A24A] auth-plate-progress-fill"
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Live Backend & Database Status Bar */}
              <div className="flex items-center gap-2.5 px-3.5 py-2 rounded-lg bg-[#09090B]/75 border border-[#F5F2EB]/8 font-editorial-mono text-[0.62rem] text-[#A19B90]">
                <span className="relative flex h-2 w-2 shrink-0">
                  {serverHealthy && !shouldReduceMotion && (
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-65" />
                  )}
                  <span
                    className={`relative inline-flex rounded-full h-2 w-2 ${
                      serverHealthy ? "bg-emerald-400" : "bg-amber-400"
                    }`}
                  />
                </span>
                <span>
                  {serverHealthy
                    ? "Servidor & Base de Datos Conectados"
                    : "Reconectando con el servidor..."}
                </span>
              </div>
            </motion.div>
          </div>

          {/* =============================================================== */}
          {/* RIGHT 7 COLUMNS: AUTHENTICATION CHAMBER                         */}
          {/* =============================================================== */}
          <div className="lg:col-span-7 px-6 py-8 sm:px-10 sm:py-10 xl:px-12 flex flex-col justify-center relative z-20 bg-[#0E0E11]">
            {/* Subtle top hairline glow inside right chamber */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-0 left-12 right-12 h-[1px] bg-gradient-to-r from-transparent via-[#C9A24A]/35 to-transparent"
            />

            {/* Mobile Back Link */}
            <div className="lg:hidden mb-6">
              <Link
                to="/"
                onClick={(e) => {
                  if (onBack) {
                    onBack(e);
                  } else {
                    document.querySelectorAll('input[type="password"]').forEach((el) => {
                      el.value = "";
                      el.defaultValue = "";
                    });
                  }
                }}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#121216] border border-[#F5F2EB]/12 font-editorial-mono text-[0.66rem] uppercase tracking-[0.14em] text-[#A19B90] hover:text-[#DFBC6A] hover:border-[#C9A24A]/45 transition-[color,border-color] duration-200"
              >
                <ArrowLeft className="w-3.5 h-3.5 text-[#C9A24A]" />
                <span>Volver al inicio</span>
              </Link>
            </div>

            {children}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
